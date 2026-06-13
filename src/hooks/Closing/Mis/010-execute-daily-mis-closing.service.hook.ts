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
    TRA_INTEREST_POSTING_IN_MIS_ACCOUNT,
    TRA_INTEREST_TRANSFER_MIS_TO_SAVING_ACCOUNT,
} from '../../../dto/constants';

@Hook(HookNames.BRANCH_MIS_DAILY_CLOSING)
@Injectable()
export class DailyMISCLosingCreateTempTables extends BaseHook {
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
           

            INSERT INTO TempMISAccountsDailyClosing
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
                a.scheme_json->>'$.mis_interest_posting' as mis_interest_posting_mode,
                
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
                sb_cr.branch_id AS sb_cr_branch_id,
                sb_branch.Code AS sb_branch_code,

                (sb_cr.branch_id != a.branch_id) AS is_branchAndDivision,  -- ← added here
                -- MIS BND
                mis_bnd.id AS mis_bnd_account_id,
                mis_bnd.AccountNumber AS mis_bnd_AccountNumber,
                mis_bnd.scheme_id AS mis_bnd_scheme_id,
                mis_bnd.scheme_name AS mis_bnd_scheme_name,
                mis_bnd.scheme_type AS mis_bnd_scheme_type,
                mis_bnd.scheme_sub_type AS mis_bnd_scheme_sub_type,
                mis_bnd.scheme_json->>'$.balance_sheet_id' AS mis_bnd_balance_sheet_id,
                mis_bnd.branch_id AS mis_bnd_branch_id,

                -- SB BND
                sb_bnd.id AS sb_bnd_account_id,
                sb_bnd.AccountNumber AS sb_bnd_AccountNumber,
                sb_bnd.scheme_id AS sb_bnd_scheme_id,
                sb_bnd.scheme_name AS sb_bnd_scheme_name,
                sb_bnd.scheme_type AS sb_bnd_scheme_type,
                sb_bnd.scheme_sub_type AS sb_bnd_scheme_sub_type,
                sb_bnd.scheme_json->>'$.balance_sheet_id' AS sb_bnd_balance_sheet_id,
                sb_bnd.branch_id AS sb_bnd_branch_id,
                
                a.CurrentInterest,
                0 AS firstInterestPost,
                0 AS currentCalculateInterest,
                0 AS PostInterest,
                a.LastCurrentInterestUpdatedAt,
                a.MaturedStatus,
                a.maturity_date AS maturity_date,
                a.intrest_to_account_id,
                a.Amount,
                a.scheme_json->>'$.Interest' as Interest,
                DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) AS interest_days,
                MONTH(@on_date) as current_month,
                DAY(@on_date) as current_day,
                (DATE(a.maturity_date) = DATE_ADD(DATE('${onDate}'), INTERVAL 1 DAY)) AS is_maturing, -- True if account has matured
                '' AS int_posting_narration ,
                '' AS sb_deposit_narration
            FROM accounts a
            JOIN branches b ON a.branch_id = b.id
            LEFT JOIN accounts int_dr ON int_dr.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PAID_ON} ',a.scheme_name) AND int_dr.branch_id = a.branch_id
            LEFT JOIN accounts sb_cr ON sb_cr.id = a.intrest_to_account_id
            LEFT JOIN branches sb_branch ON sb_branch.id = sb_cr.branch_id   -- ✅ sb_cr already joined
            
            LEFT JOIN accounts mis_bnd ON mis_bnd.AccountNumber = CONCAT(sb_branch.Code, ' Branch & Divisions for ',b.Code) AND mis_bnd.branch_id = a.branch_id
            LEFT JOIN accounts sb_bnd ON sb_bnd.AccountNumber = CONCAT(b.Code, ' Branch & Divisions for ',sb_branch.Code) AND sb_bnd.branch_id = sb_cr.branch_id

            WHERE a.account_type = 'MIS' 
              AND a.MaturedStatus = FALSE
              AND a.branch_id = @branch_id
              AND a.DefaultAC = 0 
              AND a.created_at < '${onDate}'
              AND 
                (DATEDIFF(DATE(a.maturity_date), DATE_ADD(@on_date, INTERVAL 1 DAY)) = 0 
                -- OR 
                --     (
                --         DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) > 0 
                --         -- AND
                --         -- DATEDIFF(@on_date, a.LastCurrentInterestUpdatedAt) % 365 = 0
                --     )
                ) -- Maturity date condition
                   
            ;
            
          -- Step 2.1: Calculate Interest Provision for MIS Accounts Monthly
            UPDATE TempMISAccountsDailyClosing
            SET 
                interest_days = CASE
                    WHEN is_maturing = 1 THEN interest_days + 1  -- Maturity day bhi count karo
                    WHEN interest_days >= 30 THEN 30
                    WHEN current_month = 2 AND interest_days >= current_day THEN 30
                    ELSE interest_days + 1
                END,
                
                currentCalculateInterest = IFNULL(ROUND(
                    CASE
                        -- Maturity par: agar interest_days + 1 = 30 ya zyada to monthly interest
                        WHEN is_maturing = 1 AND (interest_days + 1) >= 30 THEN (Amount * Interest / 1200)
                        -- Normal 30 days complete
                        WHEN interest_days >= 30 AND is_maturing = 0 THEN (Amount * Interest / 1200)
                        -- Maturity par partial days
                        WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
                        -- Daily calculation
                        ELSE (Amount * Interest * interest_days / 36500)
                    END, 0), 0),
                
                CurrentInterest = IFNULL(ROUND(
                    CurrentInterest + 
                    CASE
                        WHEN is_maturing = 1 AND (interest_days + 1) >= 30 THEN (Amount * Interest / 1200)
                        WHEN interest_days >= 30 AND is_maturing = 0 THEN (Amount * Interest / 1200)
                        WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
                        ELSE (Amount * Interest * interest_days / 36500)
                    END, 0), 0),
                
                LastCurrentInterestUpdatedAt = @on_date
            WHERE 
                on_date = '${onDate}'
                AND mis_interest_posting_mode = 'Monthly';

            -- Step 2.2: Calculate Interest Provision for MIS Accounts Quarterly
            -- Step 2.1: Calculate Interest Provision for MIS Accounts Monthly
UPDATE TempMISAccountsDailyClosing
SET 
    interest_days = CASE
        -- Agar pehli baar hai (opening day) to 1 se start karo
        WHEN interest_days = 0 THEN 1
        -- Agar already 30 days ho gaye to reset (har month 30 din count hota hai)
        WHEN interest_days >= 30 THEN 1
        -- Maturity day bhi count karo
        WHEN is_maturing = 1 THEN interest_days + 1
        -- Normal increment
        ELSE interest_days + 1
    END,
    
    currentCalculateInterest = IFNULL(ROUND(
        CASE
            -- Maturity par: agar interest_days + 1 >= 30 to monthly interest
            WHEN is_maturing = 1 AND (interest_days + 1) >= 30 THEN (Amount * Interest / 1200)
            -- Normal 30 days complete (ab reset hoke 1 ho gaya)
            WHEN interest_days = 1 THEN (Amount * Interest / 1200)
            -- Maturity par partial days
            WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
            -- Daily calculation
            ELSE (Amount * Interest * interest_days / 36500)
        END, 0), 0),
    
    CurrentInterest = IFNULL(ROUND(
        CurrentInterest + 
        CASE
            WHEN is_maturing = 1 AND (interest_days + 1) >= 30 THEN (Amount * Interest / 1200)
            WHEN interest_days = 1 THEN (Amount * Interest / 1200)
            WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
            ELSE (Amount * Interest * interest_days / 36500)
        END, 0), 0),
    
    LastCurrentInterestUpdatedAt = @on_date
WHERE 
    on_date = '${onDate}'
    AND mis_interest_posting_mode = 'Monthly';

-- Step 2.2: Calculate Interest Provision for MIS Accounts Quarterly
UPDATE TempMISAccountsDailyClosing
SET 
    interest_days = CASE
        -- Agar pehli baar hai (opening day) to 1 se start karo
        WHEN interest_days = 0 THEN 1
        -- Agar already 90 days ho gaye to reset (3 months × 30 = 90)
        WHEN interest_days >= 90 THEN 1
        -- Maturity day bhi count karo
        WHEN is_maturing = 1 THEN interest_days + 1
        -- Normal increment
        ELSE interest_days + 1
    END,
    
    currentCalculateInterest = IFNULL(ROUND(
        CASE
            -- Maturity par: agar interest_days + 1 >= 90 to quarterly interest (3 months)
            WHEN is_maturing = 1 AND (interest_days + 1) >= 90 THEN 3 * (Amount * Interest / 1200)
            -- Normal 90 days complete (ab reset hoke 1 ho gaya)
            WHEN interest_days = 1 THEN 3 * (Amount * Interest / 1200)
            -- Maturity par partial days
            WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
            -- Daily calculation
            ELSE (Amount * Interest * interest_days / 36500)
        END, 0), 0),
    
    CurrentInterest = IFNULL(ROUND(
        CurrentInterest + 
        CASE
            WHEN is_maturing = 1 AND (interest_days + 1) >= 90 THEN 3 * (Amount * Interest / 1200)
            WHEN interest_days = 1 THEN 3 * (Amount * Interest / 1200)
            WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
            ELSE (Amount * Interest * interest_days / 36500)
        END, 0), 0),
    
    LastCurrentInterestUpdatedAt = @on_date
WHERE 
    on_date = '${onDate}'
    AND mis_interest_posting_mode = 'Quarterly';

-- Step 2.3: Calculate Interest Provision for MIS Accounts Half-Yearly
UPDATE TempMISAccountsDailyClosing
SET 
    interest_days = CASE
        -- Agar pehli baar hai (opening day) to 1 se start karo
        WHEN interest_days = 0 THEN 1
        -- Agar already 180 days ho gaye to reset (6 months × 30 = 180)
        WHEN interest_days >= 180 THEN 1
        -- Maturity day bhi count karo
        WHEN is_maturing = 1 THEN interest_days + 1
        -- Normal increment
        ELSE interest_days + 1
    END,
    
    currentCalculateInterest = IFNULL(ROUND(
        CASE
            -- Maturity par: agar interest_days + 1 >= 180 to half-yearly interest (6 months)
            WHEN is_maturing = 1 AND (interest_days + 1) >= 180 THEN 6 * (Amount * Interest / 1200)
            -- Normal 180 days complete (ab reset hoke 1 ho gaya)
            WHEN interest_days = 1 THEN 6 * (Amount * Interest / 1200)
            -- Maturity par partial days
            WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
            -- Daily calculation
            ELSE (Amount * Interest * interest_days / 36500)
        END, 0), 0),
    
    CurrentInterest = IFNULL(ROUND(
        CurrentInterest + 
        CASE
            WHEN is_maturing = 1 AND (interest_days + 1) >= 180 THEN 6 * (Amount * Interest / 1200)
            WHEN interest_days = 1 THEN 6 * (Amount * Interest / 1200)
            WHEN is_maturing = 1 THEN (Amount * Interest * (interest_days + 1) / 36500)
            ELSE (Amount * Interest * interest_days / 36500)
        END, 0), 0),
    
    LastCurrentInterestUpdatedAt = @on_date
WHERE 
    on_date = '${onDate}'
    AND mis_interest_posting_mode = 'Half-Yearly';

-- Step 3.1: First get the already posted interest
UPDATE TempMISAccountsDailyClosing
SET 
    firstInterestPost = IFNULL(
        (SELECT tr.amountCr 
        FROM transaction_row tr 
        WHERE tr.account_id = mis_account_id
        AND on_date = '${onDate}' 
        AND tr.transaction_type_id = ${transactionTypeId} 
        ORDER BY tr.id ASC 
        LIMIT 1),
        0
    )
WHERE on_date = '${onDate}';

-- Step 3.2: Calculate PostInterest
UPDATE TempMISAccountsDailyClosing
SET 
    PostInterest = CASE
        -- Agar maturity hai AUR account ki opening date month ki 1st tarikh hai
        -- to matlab first period se hi account active tha, maturity par current post karo
        WHEN is_maturing = 1 AND DAY(mis_created_at) = 1 
        THEN currentCalculateInterest
        
        -- Normal case: current - already posted (mid-period openings)
        ELSE (currentCalculateInterest - firstInterestPost)
    END
WHERE on_date = '${onDate}';
            
            UPDATE TempMISAccountsDailyClosing
            SET 
                int_posting_narration = CONCAT('MIS Monthly Interest Posting in ', mis_AccountNumber),
                sb_deposit_narration = CONCAT('MIS Monthly Interest Deposited from ', mis_AccountNumber, ' to ', sb_cr_account_AccountNumber)
            WHERE
                on_date = '${onDate}';
        `;

        // TODO create procedure to revert provision for matured accounts
        // TODO Mark accounts as matured

        await this.sequelize.query(sql, { transaction });

        const markAccountsMatured: string = `
        UPDATE accounts a
        JOIN TempMISAccountsDailyClosing tfadc ON a.id = tfadc.mis_account_id
        SET a.MaturedStatus = 1
        WHERE 
            tfadc.is_maturing = 1
        AND
            tfadc.on_date = '${onDate}'
        ;
    `;

        await this.sequelize.query(markAccountsMatured, {
            transaction,
        });

        await this.sequelize.query(
            `CALL ProcessMISAccountInterestPostingToAccountsTransactionsDaily('${onDate}');`,
            {
                transaction,
            },
        );
        await this.sequelize.query(
            `CALL ProcessMISAccountTransferSavingDepositDaily('${onDate}');`,
            {
                transaction,
            },
        );
        await this.sequelize.query(
            `CALL ProcessMISAccountTransferBNDDepositDaily('${onDate}');`,
            {
                transaction,
            },
        );
        await this.sequelize.query(
            `CALL ProcessSavingMISBranchAndDivisionTransferToSaving('${onDate}');`,
            {
                transaction,
            },
        );
        return previousData;
    }
}

/* previous code for interest Days and calculate and post interest */

/* -- Step 2.1: Calculate Interest Provision for MIS Accounts Monthly
            UPDATE TempMISAccountsDailyClosing
            
            SET interest_days = CASE
                WHEN interest_days >= 30 THEN 30
                WHEN current_month = 2 AND interest_days >= current_day THEN 30
                ELSE interest_days + 1
                END,
                    
                currentCalculateInterest = IFNULL (ROUND(
                    CASE
                    WHEN interest_days = 30 OR is_maturing = 1 THEN (Amount * Interest / 1200)
                    ELSE (Amount * Interest * interest_days / 36500)
                    END, 0),0),
                CurrentInterest = IFNULL ( ROUND(
                        CurrentInterest + 
                CASE
                WHEN interest_days = 30 OR is_maturing = 1 THEN (Amount * Interest / 1200)
                ELSE (Amount * Interest * interest_days / 36500)
                END, 0),0),
                
            LastCurrentInterestUpdatedAt = @on_date
            WHERE 
                on_date = '${onDate}'
            AND
                mis_interest_posting_mode = 'Monthly'   
            ;
            
            -- Step 2.2: Calculate Interest Provision for MIS Accounts Quarterly
            UPDATE TempMISAccountsDailyClosing
            
            SET interest_days = CASE
                WHEN interest_days >= 90 THEN 90
                WHEN current_month = 2 AND interest_days >= current_day THEN 90
                ELSE interest_days + 1
                END,
                    
                currentCalculateInterest = IFNULL (ROUND(
                    CASE
                    WHEN interest_days = 90 OR is_maturing = 1 THEN 3 * (Amount * Interest / 1200)
                    ELSE (Amount * Interest * interest_days / 36500)
                    END, 0),0),
                CurrentInterest = IFNULL ( ROUND(
                        CurrentInterest + 
                CASE
                WHEN interest_days = 90 OR is_maturing = 1 THEN 3 * (Amount * Interest / 1200)
                ELSE (Amount * Interest * interest_days / 36500)
                END, 0),0),
                
            LastCurrentInterestUpdatedAt = @on_date
            WHERE 
                on_date = '${onDate}'
            AND
                mis_interest_posting_mode = 'Quarterly'   
                ;
            
            -- Step 2.3: Calculate Interest Provision for MIS Accounts Half-Yearly
            UPDATE TempMISAccountsDailyClosing
            
            SET interest_days = CASE
                WHEN interest_days >= 180 THEN 180
                WHEN current_month = 2 AND interest_days >= current_day THEN 180
                ELSE interest_days + 1
                END,
                    
                currentCalculateInterest = IFNULL (ROUND(
                    CASE
                    WHEN interest_days = 180 THEN 6 * (Amount * Interest / 1200)
                    ELSE (Amount * Interest * interest_days / 36500)
                    END, 0),0),
                CurrentInterest = IFNULL ( ROUND(
                        CurrentInterest + 
                CASE
                WHEN interest_days = 180 THEN 6 * (Amount * Interest / 1200)
                ELSE (Amount * Interest * interest_days / 36500)
                END, 0),0),
                
            LastCurrentInterestUpdatedAt = @on_date
            WHERE 
                on_date = '${onDate}'
            AND
                mis_interest_posting_mode = 'Half-Yearly'   
                ;
            
            -- Step 3: Get First Interest Post In MIS Accounts
            UPDATE TempMISAccountsDailyClosing
            SET 
                firstInterestPost = IFNULL(
                    (SELECT tr.amountCr 
                    FROM transaction_row tr 
                    WHERE tr.account_id = mis_account_id
                    AND on_date = '${onDate}' 
                    AND tr.transaction_type_id = ${transactionTypeId} 
                    ORDER BY tr.id ASC 
                    LIMIT 1),
                    0
                ),
            PostInterest = (currentCalculateInterest - firstInterestPost)
            WHERE on_date = '${onDate}';  



*/
