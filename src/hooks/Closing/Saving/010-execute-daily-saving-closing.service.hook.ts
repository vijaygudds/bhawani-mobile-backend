import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import {
    MINIMUM_BALANCE_CHARGE_RECEIVED_ON,
    TRA_DIVIDEND_PAID,
    TRA_INTEREST_POSTING_IN_SAVINGS,
    TRA_MINIMUM_BALANCE_CHARGES,
} from '../../../dto/constants';
import { TransactionService } from '../../../transaction/transaction.service';

@Hook(HookNames.BRANCH_SAVING_DAILY_CLOSING)
@Injectable()
export class DailySBCAClosing extends BaseHook {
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
        // return previousData;
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const quarter =
            previousData.user.workingDate.getFinancialQuarter('both');
        const quarterStartDate = quarter.startDate;
        const quarterYearEndDate = quarter.endDate;
        const transactionInterestPostingTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_SAVINGS,
            );
        // const transactionDividendPaidTypeId =
        //     await this.transactionService.getTransactionTypeId(
        //         TRA_DIVIDEND_PAID,
        //     );
        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
           -- SET @quarter_start_date = '${quarterStartDate}';
           -- SET @quarter_end_date = '${quarterYearEndDate}';
            
            
           INSERT INTO TempSBCAAccountsDailyClosing
            SELECT
                NULL AS id,
                '${onDate}' AS on_date,
                acc.branch_id,
                br.Code AS branch_code,
                ${transactionInterestPostingTypeId} as transaction_int_post_type_id,
               
                acc.id AS sb_account_id,
                acc.AccountNumber as sb_AccountNumber,
                acc.created_at as sb_created_at,
                acc.LockingStatus as sb_LockingStatus,
               
                acc.scheme_id as sb_scheme_id,
                acc.scheme_name as sb_scheme_name,
                acc.scheme_type as sb_scheme_type,
                acc.scheme_sub_type as sb_scheme_sub_type,
                acc.scheme_json->>'$.balance_sheet_id' as sb_balance_sheet_id,
                
                acc.OpeningBalanceCr,
                acc.CurrentBalanceCr,
                acc.OpeningBalanceDr,
                acc.CurrentBalanceDr,
            
                ((acc.OpeningBalanceCr + acc.CurrentBalanceCr) - (acc.OpeningBalanceDr + acc.CurrentBalanceDr)) AS balance,
                (
                    SELECT tr.created_at
                    FROM transaction_row tr
                    WHERE tr.account_id = acc.id
                    AND tr.transaction_type_id <> ${transactionInterestPostingTypeId}
                    ORDER BY tr.created_at DESC
                    LIMIT 1
                ) AS last_transaction_date,
                
                0 AS days_diff
                
            FROM accounts acc
           INNER JOIN branches br ON acc.branch_id = br.id
           WHERE acc.account_type = 'Saving'
               AND acc.ActiveStatus = TRUE
               AND acc.LockingStatus = FALSE
               -- [ CHECK CHECK made ->> to -> in below line ]
               AND acc.scheme_json->'$.is_security' = 0 
               AND acc.branch_id = @branch_id
               AND acc.created_at < @on_date
             --  AND acc.scheme_json->>'$.name' NOT LIKE '%Security Saving%'
              --  AND acc.scheme_json->>'$.name' NOT LIKE '%AGENTS SECURITY SAVING%'
               AND DATEDIFF('${onDate}', (
                SELECT MAX(tr.created_at)
                FROM transaction_row tr
                WHERE tr.account_id = acc.id
                AND tr.transaction_type_id <> ${transactionInterestPostingTypeId}
            )) >= 180
               ;
               -- Update the Get Days Diff of Temp TransactionDate
               
               UPDATE TempSBCAAccountsDailyClosing trc 
               SET days_diff = DATEDIFF('${onDate}', trc.last_transaction_date) 
               WHERE trc.on_date = '${onDate}';

               
               
                -- Update the LockingStatus of accounts
                UPDATE accounts a
                INNER JOIN TempSBCAAccountsDailyClosing trc ON a.id = trc.sb_account_id
                SET 
                    a.locking_type = 'InOperative', 
                    a.LockingStatus = TRUE, 
                    a.lock_status_changed_reason = 'InOperative'
                WHERE trc.on_date = '${onDate}';
                  
                INSERT INTO xLog 
                SELECT 
                    null as id,
                    '${previousData.user.id}' as staff_id,
                    'SavingAccount' as model_class,
                    acc.sb_account_id as pk_id, -- Assuming sb_account_id is the primary key of TempSBCAAccountsDailyClosing
                    '${previousData.user.workingDate}' as created_at,
                    JSON_OBJECT(
                        'AccountNumber', acc.sb_AccountNumber,
                        'LockingStatus', acc.sb_LockingStatus,
                        'LockingReason', 'InOperative'
                    ) AS name, 
                    'Edit' as type
                FROM TempSBCAAccountsDailyClosing acc;
           `;

        await this.sequelize.query(sql, { transaction });
        // if (!previousData.modelInstance.dry_run) {
        // await this.sequelize.query(`CALL ApplyMarkDoormat('${onDate}')`, {
        //     transaction,
        // });
        // }
        return previousData;
    }
}
