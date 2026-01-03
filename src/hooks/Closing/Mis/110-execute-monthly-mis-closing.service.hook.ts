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
    TRA_INTEREST_POSTING_IN_MIS_ACCOUNT,
    TRA_INTEREST_TRANSFER_MIS_TO_SAVING_ACCOUNT,
} from '../../../dto/constants';

@Hook(HookNames.BRANCH_MIS_MONTHLY_CLOSING)
@Injectable()
export class MonthlyMISClosingUpdatePaidOn extends BaseHook {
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
        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_MIS_ACCOUNT,
            );
        const transactionTransferTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_TRANSFER_MIS_TO_SAVING_ACCOUNT,
            );
        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
            
            -- Step 1: Select MIS Accounts for Interest Provision
            
            INSERT INTO TempMISAccountsMonthlyClosing
            SELECT
                NULL as id,
                '${onDate}' as on_date,
                ${transactionTypeId} as int_transaction_type_id,
                ${transactionTransferTypeId} as sb_transaction_type_id,
                a.branch_id,
                b.Code AS branch_code,
                
                a.id AS mis_account_id,
                a.AccountNumber as mis_AccountNumber,
                a.created_at as mis_created_at,
                a.scheme_id as mis_scheme_id,
                a.scheme_name as mis_scheme_name,
                a.scheme_type as mis_scheme_type,
                a.scheme_sub_type as mis_scheme_sub_type,
                a.scheme_json->>'$.balance_sheet_id' as mis_balance_sheet_id,
                a.scheme_json->>'$.mis_interest_posting' as mis_posting_mode,
                a.CurrentInterest as mis_old_currentInterest ,
                IFNULL (a.LastCurrentInterestUpdatedAt,a.created_at ) as mis_old_currentInterestUpdatedAt,

                int_dr.id AS int_dr_account_id,
                int_dr.AccountNumber as int_dr_AccountNumber,
                int_dr.scheme_id as int_dr_scheme_id,
                int_dr.scheme_name as int_dr_scheme_name,
                int_dr.scheme_type as int_dr_scheme_type,
                int_dr.scheme_sub_type as int_dr_scheme_sub_type,
                int_dr.scheme_json->>'$.balance_sheet_id' as int_dr_balance_sheet_id,
                
                sb_cr.id AS sb_cr_account_id,
                sb_cr.AccountNumber as sb_cr_AccountNumber,
                sb_cr.scheme_id as sb_cr_scheme_id,
                sb_cr.scheme_name as sb_cr_scheme_name,
                sb_cr.scheme_type as sb_cr_scheme_type,
                sb_cr.scheme_sub_type as sb_cr_scheme_sub_type,
                sb_cr.scheme_json->>'$.balance_sheet_id' as sb_cr_balance_sheet_id,
                
                a.CurrentInterest,
                0 AS PostInterest,
                a.LastCurrentInterestUpdatedAt,
                a.MaturedStatus,
                a.intrest_to_account_id,
                a.Amount,
                a.scheme_json->>'$.Interest' as Interest,
               DATEDIFF(@on_date, 
                CASE 
                    WHEN a.LastCurrentInterestUpdatedAt IS NOT NULL THEN a.LastCurrentInterestUpdatedAt
                    ELSE a.created_At
                END
            ) AS interest_days, 
               MONTH(@on_date) as current_month,
                DAY(@on_date) as current_day,
                '' AS int_posting_narration,
                '' AS sb_deposit_narration
                
            FROM accounts a
            JOIN branches b ON a.branch_id = b.id
            LEFT JOIN accounts int_dr ON int_dr.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PAID_ON} ',a.scheme_name) AND int_dr.branch_id = a.branch_id
            LEFT JOIN accounts sb_cr ON sb_cr.id = a.intrest_to_account_id
            WHERE a.account_type = 'MIS' 
            AND a.scheme_json->'$.mis_interest_posting' = 'Monthly'
              AND a.MaturedStatus = FALSE
              AND a.branch_id = @branch_id
              AND a.DefaultAC = 0 
              AND DATE(a.created_at) <= '${onDate}' 
              AND DATEDIFF(DATE_ADD(DATE(a.created_at), INTERVAL a.scheme_json->'$.MaturityPeriod' DAY), @on_date) <> 0 
              -- AND DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) % 365 <> 0
              ;
            
            -- Step 2: Calculate Interest Provision for MIS Accounts
            UPDATE TempMISAccountsMonthlyClosing
            SET 
            -- interest_days = CASE
            --     WHEN DATE(mis_old_currentInterestUpdatedAt) = DATE(mis_created_at) AND 
            --     MONTH(mis_created_at) = MONTH('${onDate}') AND
            --     YEAR(mis_created_at) = YEAR('${onDate}') AND
            --     on_date = '${onDate}' THEN interest_days + 1
            --     ELSE  -- Otherwise, follow the previous logic for interest_days calculation
            --         CASE
            --             WHEN interest_days >= 30 THEN 30  -- Cap interest_days to 30
            --             WHEN current_month = 2 AND interest_days >= current_day THEN 30  -- If February and interest_days is greater than or equal to current_day, set to 30
            --            -- WHEN interest_days = 0 THEN 1
            --             ELSE interest_days  -- Increment interest_days by 1 for all other cases
            --         END
            -- END,
            interest_days = CASE
                -- Sirf creation date wale din hi +1 hoga
                WHEN DATE(mis_old_currentInterestUpdatedAt) = DATE(mis_created_at) AND 
                     DATE(mis_created_at) = DATE('${onDate}') AND  -- Exact date match
                     on_date = '${onDate}' THEN interest_days + 1
                
                ELSE  
                    CASE
                        WHEN interest_days >= 30 THEN 30
                        WHEN current_month = 2 AND interest_days >= current_day THEN 30
                        ELSE interest_days
                    END
            END,
            PostInterest = IFNULL(
                ROUND(
                    CASE
                        WHEN interest_days = 30 THEN (Amount * Interest / 1200)
                        ELSE (Amount * Interest * interest_days / 36500)
                    END, 0
                ), 0),
            CurrentInterest = IFNULL(
                ROUND(
                    CurrentInterest + 
                    CASE
                        WHEN interest_days = 30 THEN (Amount * Interest / 1200)
                        ELSE (Amount * Interest * interest_days / 36500)
                    END, 0
                ), 0),
            LastCurrentInterestUpdatedAt = @on_date
            WHERE 
                on_date = '${onDate}' 
            AND 
            mis_posting_mode = 'Monthly'
            ;
             
            UPDATE TempMISAccountsMonthlyClosing
            SET 
                int_posting_narration = CONCAT('MIS Monthly Interest Posting in ', mis_AccountNumber),
                sb_deposit_narration = CONCAT('MIS Monthly Interest Deposited from ', mis_AccountNumber, ' to ', sb_cr_account_AccountNumber)
            WHERE
                on_date = '${onDate}';    

        `;

        // TODO create procedure to revert provision for matured accounts
        // TODO Mark accounts as matured

        await this.sequelize.query(sql, { transaction });

        await this.sequelize.query(
            `CALL ProcessMISAccountInterestPostingMonthly('${onDate}');`,
            {
                transaction,
            },
        );
        await this.sequelize.query(
            `CALL ProcessMISAccountTransferSavingDepositMonthly('${onDate}');`,
            {
                transaction,
            },
        );

        return previousData;
    }
}
