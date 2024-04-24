import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingMonthlyDto } from '../closing-monthly.dto';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import { TransactionService } from '../../../transaction/transaction.service';
import {
    INTEREST_PAID_ON,
    INTEREST_PROVISION_ON,
    TRA_EXCESS_AMOUNT_REVERT,
    TRA_INTEREST_POSTING_IN_FIXED_ACCOUNT,
    TRA_INTEREST_PROVISION_IN_FIXED_ACCOUNT,
} from '../../../dto/constants';

@Hook(HookNames.BRANCH_FD_MONTHLY_CLOSING)
@Injectable()
export class MonthlyFDClosingUpdatePaidOn extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingMonthlyDto, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const interestProvisionTransactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_PROVISION_IN_FIXED_ACCOUNT,
            );

        const interestPostingTransactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_FIXED_ACCOUNT,
            );

        const interestExcessAmountRevert =
            await this.transactionService.getTransactionTypeId(
                TRA_EXCESS_AMOUNT_REVERT,
            );

        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
            
            -- Step 1: Select Fixed Accounts for Interest Provision
            
            
            -- Insert new data into the table
            INSERT INTO TempFixedAccountsMonthlyClosing
            SELECT
                NULL as id,
                '${onDate}' as on_date,
                ${interestProvisionTransactionTypeId} as interest_provision_transaction_type_id,
                ${interestPostingTransactionTypeId} as interest_posting_transaction_type_id,
                ${interestExcessAmountRevert} as interest_excess_amount_revert_transaction_type_id,
                a.branch_id,
                b.Code AS branch_code,
                
                a.id AS fd_account_id,
                a.AccountNumber as fd_AccountNumber,
                a.created_at as fd_created_at,
                a.scheme_id as fd_scheme_id,
                a.scheme_name as fd_scheme_name,
                a.scheme_type as fd_scheme_type,
                a.scheme_sub_type as fd_scheme_sub_type,
                a.scheme_json->>'$.balance_sheet_id' as fd_balance_sheet_id,
                a.CurrentInterest as fd_old_currentInterest ,
                a.LastCurrentInterestUpdatedAt as fd_old_currentInterestUpdatedAt,
                
                prov_a.id as prov_account_id,
                prov_a.AccountNumber as prov_AccountNumber,
                prov_a.scheme_id as prov_scheme_id,
                prov_a.scheme_name as prov_scheme_name,
                prov_a.scheme_type as prov_scheme_type,
                prov_a.scheme_sub_type as prov_scheme_sub_type,
                prov_a.scheme_json->>'$.balance_sheet_id' as prov_balance_sheet_id,
                
                
                interest_a.id as interest_account_id,
                interest_a.AccountNumber as interest_AccountNumber,
                interest_a.scheme_id as interest_scheme_id,
                interest_a.scheme_name as interest_scheme_name,
                interest_a.scheme_type as interest_scheme_type,
                interest_a.scheme_sub_type as interest_scheme_sub_type,
                interest_a.scheme_json->>'$.balance_sheet_id' as interest_balance_sheet_id,
                
                a.CurrentInterest,
                0 AS ProvisionInterest,
                a.LastCurrentInterestUpdatedAt,
                a.MaturedStatus,
                a.intrest_to_account_id,
                a.Amount,
                a.maturity_date AS maturity_date,
                a.scheme_json->>'$.Interest' as Interest,
                DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) AS interest_days,
                FLOOR(DATEDIFF(@on_date, a.created_at) / 365) AS years_passed,
                (DATEDIFF(@on_date, a.created_at) - 1) % 365 AS days_over_years_passed,
                (DATE(a.maturity_date) = DATE_ADD(@on_date, INTERVAL 1 DAY)) AS is_maturing, -- True if account has matured
                NULL AS prov_narration,
                NULL AS int_post_narration
            FROM accounts a
            JOIN branches b ON a.branch_id = b.id
            LEFT JOIN accounts prov_a ON prov_a.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PROVISION_ON} ',a.scheme_name) AND prov_a.branch_id = a.branch_id
            LEFT JOIN accounts interest_a ON interest_a.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PAID_ON} ',a.scheme_name) AND interest_a.branch_id = a.branch_id
            WHERE a.account_type = 'FD' 
              AND a.MaturedStatus = FALSE
              AND a.branch_id = @branch_id
              AND a.DefaultAC= 0 
              AND a.ActiveStatus = 1
              AND a.created_at <= @on_date
              AND DATEDIFF(DATE_ADD(DATE(a.created_at), INTERVAL a.scheme_json->'$.MaturityPeriod' DAY), @on_date) <> 0 
              AND (
                    DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) = 0 
              OR  (
                DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) % 365 <> 0 AND DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) > 0)
                )
              
              ;



              

            
              -- step 1.5: add 1 days if lastCuttentInterestUpdate is == created_at
              -- UPDATE TempFixedAccountsMonthlyClosing
              -- SET interest_days = interest_days + 1 
              -- WHERE 
              --     DATE(fd_old_currentInterestUpdatedAt) = DATE(fd_created_at) AND
              --   --  DATE(fd_created_at) = DATE('${onDate}') AND
              --     on_date = '${onDate}'
              -- ;
              UPDATE TempFixedAccountsMonthlyClosing
              SET interest_days = interest_days + 1 
              WHERE 
                  DATE(fd_old_currentInterestUpdatedAt) = DATE(fd_created_at) AND
                  MONTH(fd_created_at) = MONTH('${onDate}') AND
                  YEAR(fd_created_at) = YEAR('${onDate}') AND
                  on_date = '${onDate}';    

            -- Step 2: Calculate Interest Provision for Fixed Accounts
            
            UPDATE TempFixedAccountsMonthlyClosing
            SET 
                ProvisionInterest = ((Amount * POW(1 + (Interest / 100), years_passed)) * Interest * interest_days / 36500),
                CurrentInterest = CurrentInterest + ((Amount * POW(1 + (Interest / 100), years_passed)) * Interest * interest_days / 36500),
                LastCurrentInterestUpdatedAt = @on_date
            WHERE on_date = '${onDate}'
                ;
                -- Step 3: Update given_interest for accounts which are maturing from transaction row
                
                UPDATE TempFixedAccountsMonthlyClosing 
                SET prov_narration = CONCAT('FD Interest Provision In', ' ', fd_AccountNumber)
                WHERE on_date = '${onDate}';    
            `;

        await this.sequelize.query(sql, { transaction });

        const updateCurrentInterestInAccounts: string = `
                UPDATE accounts a
                JOIN TempFixedAccountsMonthlyClosing tfadc ON a.id = tfadc.fd_account_id
                SET a.CurrentInterest = tfadc.CurrentInterest,
                    a.LastCurrentInterestUpdatedAt = tfadc.LastCurrentInterestUpdatedAt
                WHERE tfadc.on_date = '${onDate}'    
                    ;
            `;

        await this.sequelize.query(updateCurrentInterestInAccounts, {
            transaction,
        });
        console.log('calling procedure', previousData.modelInstance.id);
        await this.sequelize.query(
            `CALL ProcessFixedAccountInterestProvisionTransactionsMonthly('${onDate}')`,
            {
                transaction,
            },
        );

        return previousData;
    }
}
