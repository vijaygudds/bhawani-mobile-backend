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
        return previousData;
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_MINIMUM_BALANCE_CHARGES,
            );

        const quarter =
            previousData.user.workingDate.getFinancialQuarter('both');
        const quarterStartDate = quarter.startDate;
        const quarterYearEndDate = quarter.endDate;

        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
            SET @quarter_start_date = '${quarterStartDate}';
            SET @quarter_end_date = '${quarterYearEndDate}';
            
            
            
            INSERT INTO TempSBCAForMinBalanceCharge
            SELECT
                NULL AS id,
                '${onDate}' AS on_date,
                ${transactionTypeId} as transaction_type_id,
                acc.branch_id,
                br.Code AS branch_code,
                
                acc.id AS sb_account_id,
                acc.AccountNumber as sb_AccountNumber,
                acc.scheme_id as sb_scheme_id,
                acc.scheme_name as sb_scheme_name,
                acc.scheme_type as sb_scheme_type,
                acc.scheme_sub_type as sb_scheme_sub_type,
                acc.scheme_json->>'$.balance_sheet_id' as sb_balance_sheet_id,
                
                sb.id as cr_account_id,
                sb.AccountNumber as cr_account_AccountNumber,
                sb.scheme_id as cr_scheme_id,
                sb.scheme_name as cr_scheme_name,
                sb.scheme_type as cr_scheme_type,
                sb.scheme_sub_type as cr_scheme_sub_type,
                sb.scheme_json->>'$.balance_sheet_id' as cr_balance_sheet_id,
                
                acc.OpeningBalanceCr,
                acc.CurrentBalanceCr,
                acc.OpeningBalanceDr,
                acc.CurrentBalanceDr,
                acc.scheme_json->>'$.MinLimit' AS min_limit,
                ((acc.OpeningBalanceCr + acc.CurrentBalanceCr) - (acc.OpeningBalanceDr + acc.CurrentBalanceDr)) AS balance,
                IFNULL((
                    SELECT TRUE
                    FROM transaction_row tr
                    JOIN transaction_types tt ON tr.transaction_type_id = tt.id
                    WHERE tt.name = '${TRA_MINIMUM_BALANCE_CHARGES}'
                      AND tr.account_id = acc.id
                      AND tr.created_at >= @quarter_start_date
                      AND tr.created_at < @quarter_end_date
                ), FALSE) AS is_min_balance_charge_applied
            FROM accounts acc
            INNER JOIN branches br ON acc.branch_id = br.id
            LEFT JOIN accounts sb ON sb.AccountNumber = CONCAT(br.Code, ' ${MINIMUM_BALANCE_CHARGE_RECEIVED_ON} ',acc.scheme_name) AND sb.branch_id = acc.branch_id
            WHERE acc.account_type = 'Saving'
              AND acc.ActiveStatus = TRUE
              AND acc.branch_id = @branch_id
              AND acc.created_at < @on_date
              AND ((acc.OpeningBalanceCr + acc.CurrentBalanceCr) - (acc.OpeningBalanceDr + acc.CurrentBalanceDr)) < acc.scheme_json->>'$.MinLimit'
              ;`;

        await this.sequelize.query(sql, { transaction });
        // if (!previousData.modelInstance.dry_run) {
        //     await this.sequelize.query(
        //         `CALL ApplyMinBalanceCharge(${onDate})`,
        //         { transaction },
        //     );
        // }
        return previousData;
    }
}
