import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import { TransactionService } from '../../../transaction/transaction.service';
import {
    INTEREST_PAID_ON,
    TRA_INTEREST_POSTING_IN_SAVINGS,
} from '../../../dto/constants';

@Hook(HookNames.BRANCH_SAVING_HALF_YEARLY_CLOSING)
@Injectable()
export class HalfYearlySBCACLosingCreateTempTables extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingDailyDTO, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_SAVINGS,
            );

        const lastHalfYearlyClosingDate =
            previousData.modelInstance.halfyearly
                .toLocaleString()
                .split(' ')[0] + ' 23:59:59';

        const sql = `
                SET @on_date = '${onDate}';
                SET @branch_id = ${branch_id};
                SET @last_half_yearly_closing = '${lastHalfYearlyClosingDate}';

                INSERT INTO TempOpeningBalances (account_id, AccountNumber, InterestRate, OpeningBalance, on_date)
                SELECT 
                    a.id AS account_id,
                    a.AccountNumber,
                    CAST(a.scheme_json->>'$.Interest' AS DECIMAL(10,2)) AS InterestRate,
                    IFNULL((
                        SELECT SUM(tr.amountCr - tr.amountDr)
                        FROM transaction_row tr
                        WHERE tr.account_id = a.id AND tr.created_at <= @last_half_yearly_closing
                    ) + a.OpeningBalanceCr - a.OpeningBalanceDr,0) AS OpeningBalance,
                    DATE_ADD(DATE(@last_half_yearly_closing), INTERVAL 1 DAY) AS on_date  -- This sets the date to the day after last closing
                FROM 
                    accounts a
                WHERE 
                    a.account_type = 'Saving' AND
                    a.MaturedStatus = 0 AND
                    a.ActiveStatus = 1 AND
                   -- a.LockingStatus = 0 AND
                   (
                        JSON_UNQUOTE(a.scheme_json->'$.is_security') = 'true'
                        OR JSON_UNQUOTE(a.scheme_json->'$.is_security') = '1'
                        OR a.LockingStatus = 0
                    ) AND
                    a.DefaultAC = 0 AND
                    a.branch_id = @branch_id;

                
                    INSERT INTO TempSavingAccountRunningInterests
                    (account_id, AccountNumber, InterestRate, TransactionDate, amountDr, amountCr, OpeningBalance, RunningBalance, DailyInterest, DaysHold, on_date)
                    SELECT
                        account_id,
                        AccountNumber,
                        InterestRate,
                        on_date AS TransactionDate,
                        0 AS amountDr,
                        0 AS amountCr,
                        OpeningBalance,
                        OpeningBalance AS RunningBalance,
                        0 AS DailyInterest,  -- No interest calculation for the initial balance row
                        0 as DaysHold,
                        '${onDate}' AS on_date
                    FROM
                        TempOpeningBalances;

                
                INSERT INTO TempSavingAccountRunningInterests
                (account_id, AccountNumber, InterestRate, TransactionDate, amountDr, amountCr, OpeningBalance, RunningBalance, DailyInterest,DaysHold, on_date)
                SELECT
                    tob.account_id,
                    tob.AccountNumber,
                    tob.InterestRate,
                    tr.created_at AS TransactionDate,
                    tr.amountDr,
                    tr.amountCr,
                    0 AS OpeningBalance,  -- Will be calculated in the next step
                    0 AS RunningBalance,  -- Will be calculated in the next step
                    0 AS DailyInterest,  -- Will be calculated later
                    0 as DaysHold,
                    @on_date AS on_date
                FROM 
                    TempOpeningBalances tob
                JOIN
                    transaction_row tr ON tr.account_id = tob.account_id AND tr.created_at > @last_half_yearly_closing AND tr.created_at <= @on_date
                ORDER BY 
                    tr.created_at;


                UPDATE TempSavingAccountRunningInterests AS main
                JOIN (
                    SELECT 
                        id,
                        account_id,
                        TransactionDate,
                        amountDr,
                        amountCr,
                        SUM(amountCr - amountDr) OVER (PARTITION BY account_id ORDER BY TransactionDate 
                        ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW) + FIRST_VALUE(OpeningBalance) OVER (PARTITION BY account_id ORDER BY TransactionDate) AS RunningBalance
                    FROM TempSavingAccountRunningInterests
                ) AS calc
                ON main.id = calc.id
                SET main.RunningBalance = calc.RunningBalance;


                -- Calculate DaysHold for each transaction
                UPDATE TempSavingAccountRunningInterests tsri
                JOIN (
                    SELECT 
                        id,
                        DATEDIFF(
                            IFNULL(LEAD(TransactionDate) OVER (PARTITION BY account_id ORDER BY TransactionDate), DATE_ADD(@on_date, INTERVAL 1 DAY)),
                            TransactionDate
                        ) AS DaysHold
                    FROM TempSavingAccountRunningInterests
                ) AS calc ON tsri.id = calc.id
                SET tsri.DaysHold = calc.DaysHold;

                UPDATE TempSavingAccountRunningInterests
                SET DailyInterest = (RunningBalance * InterestRate / 36500) * DaysHold
                WHERE on_date = '${onDate}';


                -- Aggregate Interest for Half-Yearly Closing
                INSERT INTO TempSBCAAccountsHalfYearlyInterest
                SELECT
                    NULL AS id,
                    '${onDate}' AS on_date,
                    ${transactionTypeId} as transaction_type_id,
                    acc.branch_id,
                    br.Code AS branch_code,
                    
                    acc.id AS cr_account_id,
                    acc.AccountNumber as cr_AccountNumber,
                    acc.scheme_id as cr_scheme_id,
                    acc.scheme_name as cr_scheme_name,
                    acc.scheme_type as cr_scheme_type,
                    acc.scheme_sub_type as cr_scheme_sub_type,
                    acc.scheme_json->>'$.balance_sheet_id' as cr_balance_sheet_id,
                    
                    MAX(da.id) as dr_account_id,
                    MAX(da.AccountNumber) as dr_account_AccountNumber,
                    MAX(da.scheme_id) as dr_scheme_id,
                    MAX(da.scheme_name) as dr_scheme_name,
                    MAX(da.scheme_type) as dr_scheme_type,
                    MAX(da.scheme_sub_type) as dr_scheme_sub_type,
                    MAX(da.scheme_json->>'$.balance_sheet_id') as dr_balance_sheet_id,
                    
                    ROUND(SUM(DailyInterest),2) AS TotalInterest
                FROM TempSavingAccountRunningInterests sri
                JOIN accounts acc ON sri.account_id = acc.id
                JOIN branches br ON acc.branch_id = br.id
                LEFT JOIN accounts da ON da.AccountNumber = CONCAT(br.Code, ' ${INTEREST_PAID_ON} ',acc.scheme_name) AND da.branch_id = acc.branch_id
                GROUP BY sri.account_id;
`;

        await this.sequelize.query(sql, { transaction });
        await this.sequelize.query(`CALL GiveSavingInterest('${onDate}')`, {
            transaction,
        });
        return previousData;
    }
}
