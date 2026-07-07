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
    TRA_EXCESS_AMOUNT_REVERT,
    TRA_INTEREST_POSTING_IN_RECURRING,
    TRA_RECURRING_ACCOUNT_AMOUNT_DEPOSIT,
} from '../../../dto/constants';
import { TransactionService } from '../../../transaction/transaction.service';

@Hook(HookNames.BRANCH_RD_DAILY_CLOSING)
@Injectable()
export class DailyRDCLosingCreateTempTables extends BaseHook {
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
        await this._validateData(previousData.data, ClosingDailyDTO);
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;

        const interestTransactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_RECURRING,
            );
        const revertTransactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_EXCESS_AMOUNT_REVERT,
            );

        const financialYear =
            previousData.user.workingDate.getFinancialYear('both');
        const financialYearStartDate = financialYear.startDate;
        const financialYearEndDate = financialYear.endDate + ' 23:59:59';

        const sql: string = `
        -- Set the dateSystem for which the process is being run
    
        SET @branch_id = ${branch_id};
        
        SET @financial_year_start = '${financialYearStartDate}';
        SET @financial_year_end = '${financialYearEndDate}';
        
        -- Step 0: Create a relative accounts premum in TEMP_PREMIUMS
        INSERT INTO TEMP_PREMIUMS
        SELECT
            NULL As id,
            p.id,
            p.account_id,
            a.AccountNumber,
            p.Amount,
            p.Paid,
            p.Paid as original_paid,  -- ← new column
            0 AS paid_seq,
            p.Skipped,
            p.created_at,
            p.updated_at,
            p.PaidOn,
            IFNULL(PaidOn,DueDate) as EffectivePaidDate,
            p.AgentCommissionSend,
            p.AgentCommissionPercentage,
            p.AgentCollectionChargesPercentage,
            p.DueDate,
            p.PaneltyCharged,
            p.PaneltyPosted,
            p.AgentCollectionChargesSend,
            '${onDate}' as on_date
        FROM premiums p
        INNER JOIN accounts a ON p.account_id = a.id
        WHERE a.branch_id = @branch_id
            AND a.account_type = 'Recurring' 
            AND a.MaturedStatus = FALSE 
            AND a.branch_id = @branch_id 
            AND a.ActiveStatus = 1 
            AND a.DefaultAC = 0
            AND a.created_at < '${onDate}'
            AND (
                DATEDIFF(DATE(a.maturity_date), DATE_ADD('${onDate}', INTERVAL 1 DAY)) = 0
                OR
                    (
                        MONTH(a.created_at) = MONTH(DATE_ADD('${onDate}', INTERVAL 1 DAY))
                        AND
                        DAY(a.created_at) = DAY(DATE_ADD('${onDate}', INTERVAL 1 DAY))
                        AND
                        TIMESTAMPDIFF(YEAR, a.created_at, DATE_ADD('${onDate}', INTERVAL 1 DAY)) >= 1
                    )
            )

        ORDER BY p.id ASC
        ;
        
        -- Step 1: Update premiums
        WITH RankedPremiums AS (
            SELECT
                p.premium_id,
                p.account_id,
                p.DueDate,
                p.PaidOn,
                ROW_NUMBER() OVER (PARTITION BY p.account_id ORDER BY p.premium_id DESC) AS rn
            FROM TEMP_PREMIUMS p WHERE p.on_date = '${onDate}'
        ),
        PremiumsToUpdate AS (
            SELECT
                rp.premium_id,
                (SELECT COUNT(*)
                 FROM TEMP_PREMIUMS p2
                 WHERE p2.account_id = rp.account_id
                   AND p2.PaidOn < IF(rp.rn = 1,
                                      DATE_ADD(rp.DueDate, INTERVAL 1 DAY),
                                      DATE_ADD(LAST_DAY(rp.DueDate), INTERVAL 1 DAY))
                   AND p2.premium_id <= rp.premium_id
                   AND on_date = '${onDate}'
                   ) AS new_paid_count
            FROM RankedPremiums rp
        )
        UPDATE TEMP_PREMIUMS p
        INNER JOIN PremiumsToUpdate ptu ON p.premium_id = ptu.premium_id
        SET p.Paid = ptu.new_paid_count
        WHERE p.on_date = '${onDate}';
        -- Step 1 ke turant baad (Paid column update hone ke baad), ye naya block add karo:
UPDATE TEMP_PREMIUMS tp
INNER JOIN (
    SELECT id,
           SUM(CASE WHEN PaidOn IS NOT NULL THEN 1 ELSE 0 END) 
               OVER (PARTITION BY account_id ORDER BY id ASC) AS running_paid_count
    FROM TEMP_PREMIUMS
    WHERE on_date = '${onDate}'
) ranked ON tp.id = ranked.id
SET tp.paid_seq = ranked.running_paid_count
WHERE tp.on_date = '${onDate}';    
        -- Update the premiums back to the database
        UPDATE premiums p
        INNER JOIN TEMP_PREMIUMS tp ON p.id = tp.premium_id
        SET p.Paid = tp.Paid
        WHERE tp.on_date = '${onDate}';

        
        -- Populate the temporary table with required data
        INSERT INTO TempRDDailyClosing
        SELECT
            NULL as id,
            '${onDate}' as on_date,
            ${interestTransactionTypeId} as interest_transaction_type_id,
            ${revertTransactionTypeId} as revert_transaction_type_id,
            a.branch_id,
            b.Code AS branch_code,
            a.id as cr_account_id,
            a.AccountNumber as cr_AccountNumber,
            a.created_at as cr_created_at,
            a.scheme_id as cr_scheme_id,
            a.scheme_name as cr_scheme_name,
            a.scheme_type as cr_scheme_type,
            a.scheme_sub_type as cr_scheme_sub_type,
            a.scheme_json->>'$.balance_sheet_id' as cr_balance_sheet_id,
            MAX(da.id) as dr_account_id,
            MAX(da.AccountNumber) as dr_AccountNumber,
            MAX(da.scheme_id) as dr_scheme_id,
            MAX(da.scheme_name) as dr_scheme_name,
            MAX(da.scheme_type) as dr_scheme_type,
            MAX(da.scheme_sub_type) as dr_scheme_sub_type,
            MAX(da.scheme_json->>'$.balance_sheet_id') as dr_balance_sheet_id,
           -- SUM(IFNULL(p.Amount, 0)) AS total_paid_premiums_amount,
           (SELECT MAX(Paid)
           FROM TEMP_PREMIUMS mp
           WHERE mp.account_id = a.id
           AND mp.DueDate <= '${onDate}'
           AND mp.on_date = '${onDate}') * MAX(p.Amount) AS total_paid_premiums_amount, 
           0 as interest_due,
            CASE 
                WHEN a.scheme_json->>'$.PremiumMode' = 'null' THEN NULL
                ELSE a.scheme_json->>'$.PremiumMode'
            END AS premium_mode,
            DATE_ADD(DATE(a.created_at), INTERVAL a.scheme_json->>'$.MaturityPeriod' MONTH)  <= DATE_ADD('${onDate}', INTERVAL 1 DAY) AS matured_status,
            0 as previously_paid_interest,
            a.Amount as Amount,
            a.maturity_date as maturity_date,
            (
                SELECT COUNT(*)
                FROM TEMP_PREMIUMS tpc
                WHERE tpc.account_id = a.id
                AND tpc.DueDate <= '${onDate}'
                AND tpc.on_date = '${onDate}'
            ) AS total_premiums_count,
            (
                SELECT MAX(Paid)
                FROM TEMP_PREMIUMS mp
                WHERE mp.account_id = a.id
                AND mp.DueDate <= '${onDate}'
                AND mp.PaidOn <= '${onDate}'
                AND mp.on_date = '${onDate}'
            ) AS MaxPaid,
            a.scheme_json->>'$.Interest' as applicable_percentage,
            0 as applicable_tier_months,
            0 as RDAccountAmountDeposit,
            TIMESTAMPDIFF(MONTH, a.created_at, '${onDate}') + 1
                + IF(DAY('${onDate}') >= DAY(a.created_at), 1, 0) as months_to_check,
            0 as years_completed,
            0 as uncompleted_months,
            0 as product,
            0 as interest,
            0 as xLoop,
            IF(a.scheme_json->>'$.PremiumMode' = 'Y',1,12) as int_duration,
            1 as i,
            0 AS is_negative,
            NULL AS positive_narration,
            NULL AS negative_narration
        FROM accounts a
        INNER JOIN branches b ON a.branch_id = b.id
        LEFT JOIN TEMP_PREMIUMS p ON a.id = p.account_id AND p.Paid >= 1 AND p.on_date = '${onDate}'
        LEFT JOIN accounts da ON da.AccountNumber = CONCAT(b.Code, ' ${INTEREST_PAID_ON} ',a.scheme_name) AND da.branch_id = a.branch_id
        WHERE 
            a.account_type = 'Recurring' 
            AND a.MaturedStatus = FALSE 
            AND a.branch_id = @branch_id 
            AND a.ActiveStatus = 1 
            AND a.DefaultAC = 0
            AND a.created_at < '${onDate}'
            AND (
                DATEDIFF(DATE(a.maturity_date), DATE_ADD('${onDate}', INTERVAL 1 DAY)) = 0
                OR
                    (
                        MONTH(a.created_at) = MONTH(DATE_ADD('${onDate}', INTERVAL 1 DAY))
                        AND
                        DAY(a.created_at) = DAY(DATE_ADD('${onDate}', INTERVAL 1 DAY))
                        AND
                        TIMESTAMPDIFF(YEAR, a.created_at, DATE_ADD('${onDate}', INTERVAL 1 DAY)) >= 1
                    )
            )
        GROUP BY a.id;
       
        
        -- Calculate previously paid interest
        UPDATE TempRDDailyClosing trc
        SET trc.previously_paid_interest = IFNULL((
            SELECT SUM(IFNULL(tr.amountCr, 0))
            FROM transaction_row tr
            INNER JOIN transaction_types tt ON tr.transaction_type_id = tt.id
            WHERE tt.name = '${TRA_INTEREST_POSTING_IN_RECURRING}'
              AND tr.account_id = trc.cr_account_id
              AND tr.created_at < '${onDate}'
            ),0)
        WHERE trc.on_date = '${onDate}';
        
        -- Calculate RDAccountAmountDeposit 
        UPDATE TempRDDailyClosing trc
        SET trc.RDAccountAmountDeposit = IFNULL((
            SELECT SUM(IFNULL(tr.amountCr, 0))
            FROM transaction_row tr
            INNER JOIN transaction_types tt ON tr.transaction_type_id = tt.id
            WHERE tt.name = '${TRA_RECURRING_ACCOUNT_AMOUNT_DEPOSIT}'
              AND tr.account_id = trc.cr_account_id
              AND tr.created_at < '${onDate}'
        ),0)
        WHERE trc.on_date = '${onDate}';
        
        
        -- Calculate interest for each account
        -- UPDATE TempRDDailyClosing trc
        -- INNER JOIN accounts a ON trc.cr_account_id = a.id
        -- SELECT 
        -- SET trc.interest_due = (
        --         CASE
        --             WHEN trc.premium_mode = 'Y' THEN ((SUM(tp.Paid * tp.Amount) + trc.previously_paid_interest) * trc.applicable_percentage) / 100
        --             ELSE ((SUM(tp.Paid * tp.Amount) + trc.previously_paid_interest) * trc.applicable_percentage) / 1200
        --         END
        --     FROM TEMP_PREMIUMS tp
        --     WHERE tp.account_id = trc.cr_account_id
        --     AND tp.EffectivePaidDate >= '${financialYearStartDate}'
        --     AND tp.EffectivePaidDate <= '${financialYearEndDate}'
        --     AND tp.on_date = '${onDate}'
        -- )
        -- WHERE trc.on_date = '${onDate}';
            
        -- Calculate Applicable Interest for un complete products
        
        UPDATE TempRDDailyClosing trc
        INNER JOIN accounts a ON trc.cr_account_id = a.id
        -- SET applicable_percentage = a.scheme_json->>'$.mature_interests_for_uncomplete_product'
        -- SET applicable_percentage = GetRDApplicableRate(
        --     a.scheme_json->>'$.pre_mature_interests',
        --     TIMESTAMPDIFF(MONTH, a.created_at, '${onDate}'),
        --     trc.MaxPaid
        -- )
        SET 
            applicable_percentage = GetRDApplicableRate(
                a.scheme_json->>'$.pre_mature_interests',
                a.id,
                a.created_at,
                '${onDate}'
            ),
            applicable_tier_months = GetRDApplicableTierMonths(
                a.scheme_json->>'$.pre_mature_interests',
                a.id,
                a.created_at,
                '${onDate}'
            )
        WHERE
            DATEDIFF(DATE(a.maturity_date), DATE_ADD('${onDate}', INTERVAL 1 DAY)) = 0
        AND 
            trc.total_premiums_count <> trc.MaxPaid
        AND 
            trc.on_date = '${onDate}';
        
        -- calculate years_completed ans set
        UPDATE TempRDDailyClosing trc
        SET years_completed = FLOOR(months_to_check / 12)
        WHERE months_to_check > 0
        AND trc.on_date = '${onDate}';
        
        UPDATE TempRDDailyClosing
        SET uncompleted_months = months_to_check - (12 * years_completed)
        WHERE on_date = '${onDate}';
        
        UPDATE TempRDDailyClosing
        SET 
        -- xLoop = years_completed + CASE WHEN uncompleted_months > 0 THEN 1 ELSE 0 END
        xLoop = CASE
            WHEN applicable_tier_months > 0 THEN
                FLOOR(applicable_tier_months / int_duration)
                + CASE WHEN (applicable_tier_months MOD int_duration) > 0 THEN 1 ELSE 0 END
            ELSE
                years_completed + CASE WHEN uncompleted_months > 0 THEN 1 ELSE 0 END
            END
        WHERE on_date = '${onDate}';
        `;

        const markAccountsMature: string = `                
                -- Update the MaturedStatus of accounts
                UPDATE accounts a
                INNER JOIN TempRDDailyClosing trc ON a.id = trc.cr_account_id AND trc.on_date = '${onDate}'
                SET a.MaturedStatus = trc.matured_status
                WHERE trc.matured_status = TRUE;
        `;

        await this.sequelize.query(sql, { transaction });
        await this.sequelize.query(
            `CALL CalculateRevertRDAmount('${onDate}');`,
            {
                transaction,
            },
        );

        await this.sequelize.query(
            `
            UPDATE TempRDDailyClosing trc SET trc.interest = ROUND( trc.interest, 0 ) WHERE trc.on_date = '${onDate}' AND trc.matured_status = TRUE;
            
            UPDATE TempRDDailyClosing trc SET trc.interest_due = trc.interest - trc.previously_paid_interest WHERE trc.on_date = '${onDate}';
            
            UPDATE TempRDDailyClosing trc
            SET 
                trc.is_negative = 1,
                trc.interest_due = ABS(trc.interest_due),
                trc.negative_narration = CONCAT('Excess Interest Revert From Account', ' ', cr_AccountNumber)
            WHERE 
                trc.interest_due < 0 
                AND     
                trc.on_date = '${onDate}';

                UPDATE TempRDDailyClosing
                SET positive_narration = CONCAT('Interest posting in RD Account', ' ', cr_AccountNumber)
                WHERE
                    is_negative = 0 AND 
                    on_date = '${onDate}';

            `,
            {
                transaction,
            },
        );

        await this.sequelize.query(markAccountsMature, { transaction });
        await this.sequelize.query(
            `CALL ProcessRDInterestPositiveTransaction('${onDate}')`,
            { transaction },
        );
        await this.sequelize.query(
            `CALL ProcessRDInterestNegativeTransaction('${onDate}')`,
            { transaction },
        );
        return previousData;
    }
}
