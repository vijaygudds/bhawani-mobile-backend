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
    INTEREST_RECEIVED_ON,
    PANEL_INTEREST_RECEIVED_ON,
    PENALTY_DUE_TO_LATE_PAYMENT_ON,
    TRA_INTEREST_POSTING_IN_LOAN,
    TRA_PENAL_INTEREST_AMOUNT_DEBIT,
    TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
} from '../../../dto/constants';

@Hook(HookNames.BRANCH_LOAN_DAILY_CLOSING)
@Injectable()
export class DailyLoanCLosingCreateTempTables extends BaseHook {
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
        const intTransactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_LOAN,
            );
        const pntTransactionTypeId =
            await this.transactionService.getTransactionTypeId(
                // TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
                TRA_PENAL_INTEREST_AMOUNT_DEBIT,
            );

        // todo panelty and grace from varchar to decimal and int

        const sql = `
        
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
            
            -- DROP TABLE IF EXISTS TempLoanPremiumUpdate;
    
            -- Step 1: Create a temporary table for premium updates
            
            
           
            INSERT INTO TempLoanPremiumUpdate
            SELECT 
                NULL as id,
                ${pntTransactionTypeId} as pnt_transaction_type_id,
                premiums.account_id AS account_id,
                premiums.id AS premium_id,
                accounts.AccountNumber AS AccountNumber,
                accounts.scheme_id AS scheme_id,
                accounts.scheme_name AS scheme_name,
                accounts.scheme_type AS scheme_type,
                accounts.scheme_sub_type AS scheme_sub_type,
                accounts.scheme_json->>'$.balance_sheet_id' AS balance_sheet_id,
                IFNULL(NULLIF(accounts.extra_info->>'$.penalty', 'null'), 0) as account_penalty,
                pnt.id as pnt_account_id,
                pnt.AccountNumber as pnt_AccountNumber,
                pnt.scheme_id as pnt_scheme_id,
                pnt.scheme_name as pnt_scheme_name,
                pnt.scheme_type as pnt_scheme_type,
                pnt.scheme_sub_type as pnt_scheme_sub_type,
                pnt.scheme_json->>'$.balance_sheet_id' as pnt_balance_sheet_id,
                accounts.branch_id AS branch_id,
                premiums.DueDate AS DueDate,
                premiums.Amount AS Amount,
                premiums.Paid AS Paid,
                0 AS due_emi,
                0 AS overdue_emi,
                0 AS overdue_emi_amount,
                CASE
                    -- if we have a penalty in the account, we will use that otherwise scheme penalty
                    WHEN NULLIF(accounts.extra_info->>'$.penalty', 'null') IS NOT NULL THEN CAST(NULLIF(accounts.extra_info->>'$.penalty', 'null') AS DECIMAL(10, 2))
                    WHEN accounts.scheme_json->>'$.panelty' = 'null' THEN NULL
                    ELSE CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10, 2))
                END AS panelty,
                CASE
                    WHEN accounts.scheme_json->>'$.panelty_grace' = 'null' THEN NULL
                    ELSE CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED)
                END AS panelty_grace,
                CASE 
                    WHEN dealers.loan_panelty_per_day = '' OR
                        dealers.loan_panelty_per_day = 'null' OR
                        dealers.loan_panelty_per_day IS NULL THEN 0
                    ELSE CAST(dealers.loan_panelty_per_day AS UNSIGNED)  -- Assuming the field should be an unsigned integer
                END AS dealer_panelty_per_day,
                premiums.PaneltyCharged AS PaneltyCharged,
                premiums.PaneltyPosted AS PaneltyPosted,
                CASE
                    WHEN accounts.extra_info->>'$.penalty' != 'null' AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10, 2)) > 0 THEN ROUND(premiums.Amount * CAST(accounts.extra_info->'$.penalty' AS DECIMAL(10, 2)) / 100)
                    WHEN accounts.scheme_json->>'$.panelty' != 'null' AND CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10, 2)) > 0 THEN ROUND(premiums.Amount * CAST(accounts.scheme_json->'$.panelty' AS DECIMAL(10, 2)) / 100)
                    ELSE LEAST(dealers.loan_panelty_per_day * 30, 300) -- Max penalty limit
                END AS new_panelty_charged,
                NULL AS pnt_narration,
                '${onDate}' as on_date
            FROM premiums
            JOIN accounts ON premiums.account_id = accounts.id
            JOIN branches b ON accounts.branch_id = b.id
           -- LEFT JOIN accounts pnt ON pnt.AccountNumber = CONCAT(b.Code, ' ${PANEL_INTEREST_RECEIVED_ON} ',accounts.scheme_name) AND pnt.branch_id = accounts.branch_id
           LEFT JOIN accounts pnt ON pnt.AccountNumber = 
        CASE 
            WHEN STR_TO_DATE(accounts.scheme_json->>'$.created_at', '%Y-%m-%d %H:%i:%s.%f') > '2019-03-31' 
            THEN CONCAT(b.Code, ' ${PANEL_INTEREST_RECEIVED_ON} ', accounts.scheme_name) 
            ELSE CONCAT(b.Code, ' ${PENALTY_DUE_TO_LATE_PAYMENT_ON} ', accounts.scheme_name)
        END
        AND pnt.branch_id = accounts.branch_id
            LEFT JOIN dealers ON accounts.dealer_id = dealers.id
            WHERE 
            --  DATE_ADD(premiums.DueDate, INTERVAL IF(accounts.scheme_json->>'$.panelty' != 'null' AND CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10, 2)) > 0, IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0), 1) DAY) <= @on_date 
               DATE_ADD(
                    premiums.DueDate, 
                    INTERVAL 
                    CASE
                        -- 1️⃣ If penalty exists in extra_info (and > 0)
                        WHEN 
                            COALESCE(accounts.extra_info->>'$.penalty', 'null') NOT IN ('null', '') 
                            AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10,2)) > 0
                        THEN IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0)

                        -- 2️⃣ Else if penalty exists in scheme_json (and > 0)
                        WHEN 
                            COALESCE(accounts.scheme_json->>'$.panelty', 'null') NOT IN ('null', '') 
                            AND CAST(accounts.scheme_json->>'$.panelty' AS DECIMAL(10,2)) > 0
                        THEN IFNULL(CAST(accounts.scheme_json->>'$.panelty_grace' AS SIGNED), 0)

                        -- 3️⃣ Default: 1 day
                        ELSE 1
                    END DAY
                ) <= @on_date
                AND premiums.Paid = FALSE
                AND premiums.PaneltyCharged = 0
                AND accounts.branch_id = @branch_id
               -- AND accounts.is_given_for_legal_process = FALSE
                AND (
                    COALESCE(accounts.scheme_json->>'$.panelty', 'null') NOT IN ('null', '') 
                    OR dealers.loan_panelty_per_day > 0
                    OR (
                        COALESCE(accounts.extra_info->>'$.penalty', 'null') NOT IN ('null', '') 
                        AND CAST(accounts.extra_info->>'$.penalty' AS DECIMAL(10,2)) > 0
                    )
                )
                AND accounts.ActiveStatus = TRUE
                AND accounts.scheme_type = 'Loan';

            
            
            
            INSERT INTO TempLoanAccountsInterestPanelties
            SELECT
                NULL as id,
                '${onDate}' as on_date,
                ${intTransactionTypeId} as int_transaction_type_id,
                ${pntTransactionTypeId} as pnt_transaction_type_id,
                a.branch_id,
                b.Code AS branch_code,
                
                a.id AS ln_account_id,
                a.AccountNumber as ln_AccountNumber,
                a.created_at as ln_created_at,
                a.scheme_id as ln_scheme_id,
                a.scheme_name as ln_scheme_name,
                a.scheme_json->>'$.balance_sheet_id' as ln_balance_sheet_id,
                
                intr.id AS int_account_id,
                intr.AccountNumber as int_AccountNumber,
                intr.scheme_id as int_scheme_id,
                intr.scheme_name as int_scheme_name,
                intr.scheme_type as int_scheme_type,
                intr.scheme_sub_type as int_scheme_sub_type,
                intr.scheme_json->>'$.balance_sheet_id' as int_balance_sheet_id,
                
                pnt.id as pnt_account_id,
                pnt.AccountNumber as pnt_AccountNumber,
                pnt.scheme_id as pnt_scheme_id,
                pnt.scheme_name as pnt_scheme_name,
                pnt.scheme_type as pnt_scheme_type,
                pnt.scheme_sub_type as pnt_scheme_sub_type,
                pnt.scheme_json->>'$.balance_sheet_id' as pnt_balance_sheet_id,
                
                a.dealer_id,
                d.name AS dealer_name,
                a.scheme_json->>'$.Interest' as Interest,
                a.Amount as LoanAmount,
                a.scheme_json->>'$.NumberOfPremiums' as NumberOfPremiums,
                a.scheme_json->>'$.ReducingOrFlatRate' as ReducingOrFlatRate,
                CASE
                    WHEN a.scheme_json->>'$.panelty' = 'null' THEN NULL
                    ELSE CAST(a.scheme_json->>'$.panelty' AS DECIMAL(10, 2))
                END AS panelty,
                CASE
                    WHEN a.scheme_json->>'$.panelty_grace' = 'null' THEN NULL
                    ELSE CAST(a.scheme_json->>'$.panelty_grace' AS SIGNED)
                END AS panelty_grace,
                0 AS total_due_panelty,
               psub.last_emi,
                psub.next_due_date,
                -- Calculating interest based on ReducingOrFlatRate
                ROUND(
                    CASE
                        WHEN a.scheme_json->>'$.ReducingOrFlatRate' = 'Reducing' THEN 0
                        WHEN a.account_type = 'Loan Against Deposit' THEN
                            (a.Amount * a.scheme_json->'$.Interest' * (a.scheme_json->'$.NumberOfPremiums')) / 1200 / a.scheme_json->'$.NumberOfPremiums'
                        WHEN a.scheme_json->>'$.ReducingOrFlatRate' = 'Flat' THEN
                            (a.Amount * a.scheme_json->'$.Interest' * (a.scheme_json->'$.NumberOfPremiums' + 1)) / 1200 / a.scheme_json->'$.NumberOfPremiums'
                        ELSE 0
                    END
                , 0) AS calculated_interest,
                NULL AS int_narration

            FROM accounts a
            JOIN (
                        SELECT 
                            account_id, 
                           MAX(CASE WHEN Paid = 0 THEN DueDate ELSE NULL END) AS last_emi,
                           MIN(CASE WHEN Paid = 0 AND DueDate > @on_date THEN DueDate ELSE NULL END) AS next_due_date
                        FROM premiums
                        WHERE DueDate = DATE(@on_date)
                        GROUP BY account_id
                    ) psub ON psub.account_id = a.id
            JOIN branches b ON a.branch_id = b.id
            LEFT JOIN accounts intr ON intr.AccountNumber = CONCAT(b.Code, ' ${INTEREST_RECEIVED_ON} ',a.scheme_name) AND intr.branch_id = a.branch_id
            LEFT JOIN accounts pnt ON pnt.AccountNumber = CONCAT(b.Code, ' ${PANEL_INTEREST_RECEIVED_ON} ',a.scheme_name) AND pnt.branch_id = a.branch_id
            JOIN dealers d ON a.dealer_id = d.id
            WHERE 
                a.branch_id = @branch_id
               -- AND a.is_in_arbitration = FALSE
                AND a.is_given_for_legal_process = 0
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = TRUE
            ;

            -- calculate recursive interest
            CALL CalculateReducingInterest('${onDate}');
              
           -- update total_due_panelty
           
           UPDATE TempLoanAccountsInterestPanelties AS tl
            INNER JOIN (
                SELECT 
                    account_id, 
                    SUM(CASE 
                            WHEN new_panelty_charged <> PaneltyPosted AND DueDate <= @on_date 
                            THEN new_panelty_charged - PaneltyPosted 
                            ELSE 0 
                        END) AS total_due_panelty
                FROM TempLoanPremiumUpdate
                WHERE on_date = '${onDate}'
                GROUP BY account_id
            ) AS tp ON tl.ln_account_id = tp.account_id
            SET tl.total_due_panelty = tp.total_due_panelty
            WHERE tl.on_date = '${onDate}'
            ;
           

                         -- due_emi / overdue_emi calculate karo, grace period wahi CASE reuse karke jo already WHERE me use ho raha hai
UPDATE TempLoanPremiumUpdate tp
INNER JOIN (
    SELECT
        p.account_id,
        SUM(CASE WHEN p.Paid = FALSE THEN 1 ELSE 0 END) AS due_emi,
        SUM(CASE
                WHEN p.Paid = FALSE
                 AND DATE_ADD(
                        p.DueDate,
                        INTERVAL
                            CASE
                                WHEN COALESCE(acc.extra_info->>'$.penalty', 'null') NOT IN ('null', '')
                                     AND CAST(acc.extra_info->>'$.penalty' AS DECIMAL(10,2)) > 0
                                THEN IFNULL(CAST(acc.scheme_json->>'$.panelty_grace' AS SIGNED), 0)
                                WHEN COALESCE(acc.scheme_json->>'$.panelty', 'null') NOT IN ('null', '')
                                     AND CAST(acc.scheme_json->>'$.panelty' AS DECIMAL(10,2)) > 0
                                THEN IFNULL(CAST(acc.scheme_json->>'$.panelty_grace' AS SIGNED), 0)
                                ELSE 1
                            END DAY
                    ) <= @on_date
                THEN 1 ELSE 0
            END) AS overdue_emi
    FROM premiums p
    JOIN accounts acc ON p.account_id = acc.id
    WHERE acc.branch_id = @branch_id
      AND acc.scheme_type = 'Loan'
      AND acc.ActiveStatus = TRUE
    GROUP BY p.account_id
) agg ON tp.account_id = agg.account_id
SET
    tp.due_emi = agg.due_emi,
    tp.overdue_emi = agg.overdue_emi
WHERE tp.on_date = '${onDate}';

-- overdue_emi_amount, loan ka Amount + Interest accounts se join karke
UPDATE TempLoanPremiumUpdate tp
INNER JOIN accounts acc ON tp.account_id = acc.id
-- SET tp.overdue_emi_amount =
--     CASE
--         WHEN tp.overdue_emi >= 1
--         THEN ROUND(
--             tp.Amount * tp.overdue_emi * 18 / 1200
--         , 2)
--         ELSE 0
--     END
SET tp.overdue_emi_amount =
    CASE
        WHEN tp.overdue_emi >= 1
             -- penalty applicable hai tabhi amount calculate karo, warna 0
             AND (COALESCE(tp.panelty, 0) > 0 OR COALESCE(tp.dealer_panelty_per_day, 0) > 0)
        THEN ROUND(
            tp.Amount * tp.overdue_emi * 18 / 1200
        , 2)
        ELSE 0
    END
WHERE tp.on_date = '${onDate}';


           -- todo UPDATE penalties form above table here

           UPDATE TempLoanPremiumUpdate
            SET pnt_narration = CONCAT('Penal Interest Debited On Loan Account', ' ', AccountNumber,' ', 'For ', ' ', MONTHNAME(DueDate))
            WHERE on_date = '${onDate}';
           
            UPDATE TempLoanAccountsInterestPanelties
            SET int_narration = CONCAT('Interest posting in Loan Account  ', ' ', ln_AccountNumber)
            WHERE on_date = '${onDate}';
        
    -- jo bhi zyada hai (new_panelty_charged ya overdue_emi_amount), wahi final panelty ban jayega
UPDATE TempLoanPremiumUpdate
SET new_panelty_charged = GREATEST(new_panelty_charged, overdue_emi_amount)
WHERE on_date = '${onDate}';        

        `;

        const premiumUpdateSql = `
        -- Step 3: Update the premiums table from the temporary table
            UPDATE premiums
            INNER JOIN TempLoanPremiumUpdate tpu ON premiums.id = tpu.premium_id
            SET 
            premiums.PaneltyCharged = tpu.new_panelty_charged,
            premiums.PaneltyPosted = tpu.new_panelty_charged
            WHERE tpu.on_date = '${onDate}'
            ;
        `;

        await this.sequelize.query(sql, { transaction });

        // if (!previousData.modelInstance.dry_run) {
        await this.sequelize.query(premiumUpdateSql, { transaction });
        await this.sequelize.query(
            `CALL ProcessLoanAccountsMemoPanelty('${onDate}')`,
            { transaction },
        );
        await this.sequelize.query(
            `CALL ProcessLoanAccountsInterestProcedure('${onDate}')`,
            { transaction },
        );
        // }
        return previousData;
    }
}
