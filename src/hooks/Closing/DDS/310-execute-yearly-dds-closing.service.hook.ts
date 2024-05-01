import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { ClosingYearlyDto } from '../closing-yearly.dto';
import { HookNames } from 'src/dto/Hooks';
import Closing from '../../../models/Closing';
import {
    INTEREST_PAID_ON,
    TRA_INTEREST_POSTING_IN_DDS,
} from '../../../dto/constants';
import { TransactionService } from '../../../transaction/transaction.service';

@Hook(HookNames.BRANCH_DDS_YEARLY_CLOSING)
@Injectable()
export class YearlyDDSInterestPosting extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingYearlyDto, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_DDS,
            );
        const financialYear =
            previousData.user.workingDate.getFinancialYear('both');
        const financialYearStartDate = financialYear.startDate;
        const financialYearEndDate = financialYear.endDate;

        const sql = `

        -- Step 1: Calculate interest for each DDS2 account
        -- Assuming financialYearStartDate and financialYearEndDate are the financial year boundaries
        SET @on_date = '${onDate}';
        SET @branch_id = ${branch_id};
        
        SET @financial_year_start = '${financialYearStartDate}';
        SET @financial_year_end = '${financialYearEndDate}';

        SET SESSION sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''));
        
       
        INSERT INTO TempDDSYearlyInterestData
        SELECT
            NULL AS id,
            '${onDate}' AS on_date,
            ${transactionTypeId} as transaction_type_id,
            acc.branch_id,
            br.Code AS branch_code,
            acc.id AS cr_account_id,
            acc.created_at as cr_created_at,
            acc.AccountNumber as cr_AccountNumber,
            acc.scheme_id as cr_scheme_id,
            acc.scheme_name as cr_scheme_name,
            acc.scheme_type as cr_scheme_type,
            acc.scheme_sub_type as cr_scheme_sub_type,
            acc.scheme_json->>'$.balance_sheet_id' as cr_balance_sheet_id,
            acc.scheme_json->>'$.PremiumMode' as PremiumMode,
            IFNULL(prm.PaidOn, prm.DueDate) AS EffectivePaidDate,
            
            (
                SELECT COALESCE(SUM(amountCr), 0)
                FROM transaction_row AS tr
                WHERE account_id = acc.id
                    AND transaction_type_id = '${transactionTypeId}'
                    AND created_at < '${onDate}'
            ) AS paid_interest,

            MAX(da.id) as dr_account_id,
            MAX(da.AccountNumber) as dr_account_AccountNumber,
            MAX(da.scheme_id) as dr_scheme_id,
            MAX(da.scheme_name) as dr_scheme_name,
            MAX(da.scheme_type) as dr_scheme_type,
            MAX(da.scheme_sub_type) as dr_scheme_sub_type,
            MAX(da.scheme_json->>'$.balance_sheet_id') as dr_balance_sheet_id,
            -- (SUM(CASE WHEN prm.PaidOn IS NOT NULL AND prm.PaidOn BETWEEN @financial_year_start AND @financial_year_end THEN prm.Amount ELSE 0 END) * acc.scheme_json->>'$.Interest' / 
            -- CASE acc.scheme_json->>'$.PremiumMode'
            --     WHEN 'Y' THEN 100
            --     ELSE 1200
            -- END) AS interest_amount
            0 AS product,
           -- 0 AS interest_amount
            (SUM(CASE 
                WHEN COALESCE(prm.PaidOn, prm.DueDate) BETWEEN @financial_year_start AND @financial_year_end THEN prm.Amount 
                ELSE 0 
            END) * acc.scheme_json->>'$.Interest' / 
                CASE acc.scheme_json->>'$.PremiumMode'
                    WHEN 'Y' THEN 100
                    ELSE 1200
                END) AS interest_amount

        FROM accounts acc
        INNER JOIN branches br ON acc.branch_id = br.id
        INNER JOIN premiums prm ON acc.id = prm.account_id
        LEFT JOIN accounts da ON da.AccountNumber = CONCAT(br.Code, ' ${INTEREST_PAID_ON} ',acc.scheme_name) AND da.branch_id = acc.branch_id
        WHERE acc.account_type = 'DDS' 
            AND acc.MaturedStatus = 0 
            AND acc.ActiveStatus = 1 
            AND acc.branch_id = @branch_id
            AND acc.created_at <= @on_date
            AND prm.DueDate BETWEEN @financial_year_start AND @financial_year_end
        GROUP BY acc.id;

        -- UPDATE TempDDSYearlyInterestData AS tdc
        -- INNER JOIN (
        --     SELECT 
        --         acc.id AS acc_id,
        --         COALESCE(SUM(CASE 
        --             WHEN COALESCE(prm.PaidOn, prm.DueDate) BETWEEN @financial_year_start AND @financial_year_end THEN prm.Amount 
        --             ELSE 0 
        --         END), 0) AS premium_sum,
        --         COALESCE(SUM(tr.amountCr), 0) AS paid_interest_sum
        --     FROM accounts AS acc
        --     LEFT JOIN premiums AS prm ON acc.id = prm.account_id AND prm.DueDate BETWEEN @financial_year_start AND @financial_year_end
        --     LEFT JOIN transaction_row AS tr ON tr.account_id = acc.id AND tr.transaction_type_id = '${transactionTypeId}' AND tr.created_at < '${onDate}'
        --     WHERE acc.created_at <= @on_date
        --     GROUP BY acc.id
        -- ) AS subquery ON tdc.cr_account_id = subquery.acc_id
        -- SET tdc.product = subquery.premium_sum + subquery.paid_interest_sum
        -- WHERE tdc.on_date = '${onDate}';



        `;

        await this.sequelize.query(sql, { transaction });
        // if (!previousData.modelInstance.dry_run) {
        // await this.sequelize.query(
        //     `CALL ProcessDDSInterestPosting('${onDate}')`,
        //     { transaction },
        // );
        // }
        return previousData;
    }
}
