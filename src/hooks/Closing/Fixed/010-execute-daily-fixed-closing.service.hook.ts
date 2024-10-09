import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import {
    INTEREST_PAID_ON,
    INTEREST_PROVISION_ON,
    TRA_EXCESS_AMOUNT_REVERT,
    TRA_INTEREST_POSTING_IN_FIXED_ACCOUNT,
    TRA_INTEREST_PROVISION_IN_FIXED_ACCOUNT,
} from '../../../dto/constants';
import { TransactionService } from '../../../transaction/transaction.service';

@Hook(HookNames.BRANCH_FD_DAILY_CLOSING)
@Injectable()
export class DailyFDCLosingCreateTempTables extends BaseHook {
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
            
            INSERT INTO TempFixedAccountsDailyClosing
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
                0 AS fd_previous__post_currentInterest,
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
                0 AS InterestToPost,
                a.LastCurrentInterestUpdatedAt,
                a.MaturedStatus,
                a.Amount,
                a.maturity_date AS maturity_date,
                a.scheme_json->>'$.Interest' as Interest,
                
                DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) AS interest_days,
                DATEDIFF(@on_date, a.created_at) + 1 AS  fd_days,
                0 AS years_passed, -- Full years passed
                0 AS days_over_years_passed,
                (DATE(a.maturity_date) = DATE_ADD(DATE('${onDate}'), INTERVAL 1 DAY)) AS is_maturing, -- True if account has matured
                0 as actual_interest,
                0 as given_interest,
                0 as adjusted_interest,
                NULL AS prov_narration,
                NULL AS narration
            FROM accounts a
            JOIN branches b ON a.branch_id = b.id
            LEFT JOIN accounts prov_a ON prov_a.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PROVISION_ON} ',a.scheme_name) AND prov_a.branch_id = a.branch_id
            LEFT JOIN accounts interest_a ON interest_a.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PAID_ON} ',a.scheme_name) AND interest_a.branch_id = a.branch_id
            WHERE a.account_type = 'FD' 
              AND a.MaturedStatus = 0
              AND a.branch_id = @branch_id
              AND a.DefaultAC= 0 
              AND a.ActiveStatus = 1
              AND a.created_at <= '${onDate}'
              AND (
                    DATEDIFF(DATE(a.maturity_date), DATE_ADD('${onDate}', INTERVAL 1 DAY)) = 0 OR 
                    ((DATEDIFF('${onDate}', a.created_at) + 1) > 0 AND (DATEDIFF('${onDate}', a.created_at) + 1) % 365 = 0)
                ) 
                  ; -- one year passed;

            
            -- UPDATE TempFixedAccountsDailyClosing
            -- SET 
            --     fd_days = fd_days - 1                    
            -- WHERE 
            --     on_date ='${onDate}'
            --    AND 
            --     is_maturing = 1;

            UPDATE TempFixedAccountsDailyClosing
                SET 
                    years_passed = FLOOR(fd_days / 365),
                   -- days_over_years_passed = (DATEDIFF(@on_date, DATE(fd_created_at)) - 1) % 365
                    days_over_years_passed = fd_days % 365
                WHERE on_date = '${onDate}';

            -- step 1.5: add 2 days if lastCuttentInterestUpdate is == created_at
            UPDATE TempFixedAccountsDailyClosing 
            SET interest_days = interest_days + 1 
            WHERE 
                DATE(fd_old_currentInterestUpdatedAt) = DATE(fd_created_at) AND 
                on_date = '${onDate}'
            ;
            
            
            -- Step 2: Calculate Interest Provision for Fixed Accounts with yer passed not matured
            
            -- UPDATE TempFixedAccountsDailyClosing
            -- SET 
            --     ProvisionInterest = ROUND(
            --         ((Amount * POW(1 + (Interest / 100), years_passed -1 )) * Interest * interest_days / 36500),
            --         2
            --     ),
            --     CurrentInterest = ROUND(CurrentInterest + ((Amount * POW(1 + (Interest / 100), years_passed -1 )) * Interest * interest_days / 36500),2), 
            --     LastCurrentInterestUpdatedAt = @on_date
            -- WHERE on_date = '${onDate}'
            --     ;

            -- Step4: Update actual interest for accounts which are maturing from transaction row
            UPDATE TempFixedAccountsDailyClosing
            SET actual_interest = ROUND(
                CASE
                    WHEN years_passed > 0 THEN
                        Amount * POW(1 + (Interest / 100), years_passed) - Amount
                      --  25000.000 * POW(1 + (13.27 / 100), 6) - 25000.000

                    ELSE 0
                END
                +
                CASE
                    WHEN days_over_years_passed > 0 THEN
                        (Amount * POW(1 + (Interest / 100), years_passed)) * Interest / 36500 * days_over_years_passed
                       -- 25000.000 * POW(1 + (13.27 / 100), 6)) * 13.27 / 36500 * 180
                    ELSE 0
                END, 0) -- Round to 0 decimal places
            WHERE is_maturing = 1 AND on_date = '${onDate}';
            

            UPDATE TempFixedAccountsDailyClosing
                    SET fd_previous__post_currentInterest = (
                        SELECT SUM(tr.amountCr)
                        FROM transaction_row tr
                        WHERE tr.account_id = fd_account_id
                        AND tr.created_at < '${onDate}'
                        AND tr.transaction_type_id = ${interestPostingTransactionTypeId}
                        )
                        WHERE on_date = '${onDate}';
                        
            UPDATE TempFixedAccountsDailyClosing
                    SET fd_previous__post_currentInterest = 0

                WHERE on_date = '${onDate}' AND fd_previous__post_currentInterest is null;

            UPDATE TempFixedAccountsDailyClosing
                SET 
                    ProvisionInterest = ROUND(
                        CASE
                            WHEN years_passed > 0 THEN
                                ((Amount * POW(1 + (Interest / 100), years_passed - 1)) * Interest * interest_days / 36500)
                            ELSE
                                ((Amount * Interest * interest_days) / 36500)
                        END,
                        3
                    ),
                    CurrentInterest = ROUND(
                        CurrentInterest + 
                        CASE
                            WHEN years_passed > 0 THEN
                                ((Amount * POW(1 + (Interest / 100), years_passed - 1)) * Interest * interest_days / 36500)
                            ELSE
                                ((Amount * Interest * interest_days) / 36500)
                        END,
                        3
                    ), 
                    LastCurrentInterestUpdatedAt = @on_date
                WHERE on_date = '${onDate}' AND is_maturing = 0;
            
                UPDATE TempFixedAccountsDailyClosing
                SET 
                    ProvisionInterest = ROUND(
                                 actual_interest - (fd_previous__post_currentInterest + fd_old_currentInterest)   
                        ,3
                    ),
                    CurrentInterest = ROUND(
                        CurrentInterest + actual_interest - (fd_previous__post_currentInterest + fd_old_currentInterest) 
                        
                        ,3
                    ), 
                    LastCurrentInterestUpdatedAt = @on_date
                WHERE on_date = '${onDate}' AND is_maturing = 1;


            
                 

            -- Step 3: Update given_interest for accounts which are maturing from transaction row

            UPDATE TempFixedAccountsDailyClosing
            SET given_interest = (SELECT SUM(tr.amountCr) FROM transaction_row tr WHERE tr.account_id = fd_account_id
                AND tr.transaction_type_id = ${interestPostingTransactionTypeId}
            ) 
            WHERE is_maturing = 1 AND on_date = '${onDate}';

            UPDATE TempFixedAccountsDailyClosing
                    SET given_interest = 0
                WHERE on_date = '${onDate}' AND is_maturing = 1 AND given_interest is null;

            -- Step 5: Update adjusted interest for accounts which are maturing from transaction row
            UPDATE TempFixedAccountsDailyClosing
            SET adjusted_interest = actual_interest - given_interest
            WHERE is_maturing = 1 AND on_date = '${onDate}';

            
            -- Step 6: Update Interest To Post 
            UPDATE TempFixedAccountsDailyClosing 
            SET InterestToPost = ROUND(CurrentInterest + adjusted_interest,2)
            WHERE on_date = '${onDate}';
            
            UPDATE TempFixedAccountsDailyClosing 
            SET prov_narration = CONCAT('Interest Provision in FD Account', ' ', fd_AccountNumber)
            WHERE on_date = '${onDate}';
            
            UPDATE TempFixedAccountsDailyClosing 
            SET narration = CONCAT('Yearly/Maturity Interest Posting To', ' ', fd_AccountNumber)
            WHERE is_maturing = 1 AND on_date = '${onDate}';
        `;

        await this.sequelize.query(sql, { transaction });

        const updateCurrentInterestInAccounts: string = `
                UPDATE accounts a
                JOIN TempFixedAccountsDailyClosing tfadc ON a.id = tfadc.fd_account_id
                SET 
                    a.CurrentInterest = ROUND(tfadc.ProvisionInterest + tfadc.CurrentInterest,2),
                    a.LastCurrentInterestUpdatedAt = tfadc.LastCurrentInterestUpdatedAt;
                `;

        await this.sequelize.query(updateCurrentInterestInAccounts, {
            transaction,
        });

        await this.sequelize.query(
            `CALL ProcessFixedAccountInterestProvisionTransactionsDaily('${onDate}');`,
            {
                transaction,
            },
        );

        await this.sequelize.query(
            `CALL ProcessFixedAccountInterestPostingTransactionsDaily('${onDate}');`,
            {
                transaction,
            },
        );

        // await this.sequelize.query(
        //     `CALL ProcessFixedAccountAdjustLessGivenAmountOnMatureDaily('${onDate}');`,
        //     {
        //         transaction,
        //     },
        // );

        // await this.sequelize.query(
        //     `CALL ProcessFixedAccountAdjustAccessGivenAmountOnMatureDaily('${onDate}');`,
        //     {
        //         transaction,
        //     },
        // );

        const markAccountsMatured: string = `
                UPDATE accounts a
                JOIN TempFixedAccountsDailyClosing tfadc ON a.id = tfadc.fd_account_id
                SET a.MaturedStatus = 1, a.CurrentInterest = 0, a.LastCurrentInterestUpdatedAt = '${onDate}',
                    ActiveStatus = 0
                WHERE 
                    tfadc.is_maturing = 1
                AND
                    tfadc.on_date = '${onDate}'
                ;
            `;

        await this.sequelize.query(markAccountsMatured, {
            transaction,
        });

        return previousData;
    }
}
