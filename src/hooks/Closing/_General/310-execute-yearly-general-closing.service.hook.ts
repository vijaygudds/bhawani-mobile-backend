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
    BRANCH_TDS_ACCOUNT,
    MINIMUM_BALANCE_CHARGE_RECEIVED_ON,
    TRA_DIVIDEND_PAID,
    TRA_INTEREST_POSTING_IN_SAVINGS,
    TRA_MINIMUM_BALANCE_CHARGES,
    TRA_TDS_REVERT,
} from '../../../dto/constants';
import { TransactionService } from '../../../transaction/transaction.service';

@Hook(HookNames.BRANCH_GENERAL_YEARLY_CLOSING)
@Injectable()
export class YearlyGeneralClosing extends BaseHook {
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
        await this.validateData(previousData.data, ClosingDailyDTO);
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const financialYear =
            previousData.user.workingDate.getFinancialYear('both');
        const financialYearStartDate = financialYear.startDate;
        const financialYearEndDate = financialYear.endDate + ' 23:59:59';
        const transactionInterestPostingTypeId =
            await this.transactionService.getTransactionTypeId(TRA_TDS_REVERT);
        // const transactionDividendPaidTypeId =
        //     await this.transactionService.getTransactionTypeId(
        //         TRA_DIVIDEND_PAID,
        //     );
        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
            SET @financial_year_start = '${financialYearStartDate}';
            SET @financial_year_end = '${financialYearEndDate}';

            -- SET SESSION sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''));
            
            INSERT INTO TempAgentTDSRevertYearlyClosing
            SELECT
                NULL AS id,
                '${onDate}' AS on_date,
                MAX(acc.branch_id) AS branch_id,
                MAX(br.Code) AS branch_code,
                ${transactionInterestPostingTypeId} AS transaction_tds_revert_type_id,


                att.agent_id AS agent_id,
                MAX(ag.code_no) AS agent_code,
                MAX(ag.created_at) AS agent_created_at,
                MAX(m.name) AS agent_member_name,

                
                MAX(acc.id) AS sb_account_id,
                MAX(acc.AccountNumber) AS sb_AccountNumber,
                MAX(acc.scheme_id) AS sb_scheme_id,
                MAX(acc.scheme_name) AS sb_scheme_name,
                MAX(acc.scheme_type) AS sb_scheme_type,
                MAX(acc.scheme_sub_type) AS sb_scheme_sub_type,
                MAX(acc.scheme_json->>'$.balance_sheet_id') AS sb_balance_sheet_id,

                MAX(dr.id) AS dr_account_id,
                MAX(dr.AccountNumber) AS dr_AccountNumber,
                MAX(dr.created_at) AS dr_created_at,
                MAX(dr.scheme_id) AS dr_scheme_id,
                MAX(dr.scheme_name) AS dr_scheme_name,
                MAX(dr.scheme_type) AS dr_scheme_type,
                MAX(dr.scheme_sub_type) AS dr_scheme_sub_type,
                MAX(dr.scheme_json->>'$.balance_sheet_id') AS dr_balance_sheet_id,

                SUM(att.total_commission) AS totalCommission,
                SUM(att.tds) AS totalTDS,
                SUM(att.net_commission) AS totalNetCommission,

                '' AS narration

            FROM agent_tds att
            LEFT JOIN agents ag ON att.agent_id = ag.id
            LEFT JOIN members m ON ag.member_id = m.id
            LEFT JOIN branches br ON acc.branch_id = br.id
            LEFT JOIN accounts acc ON ag.account_id = acc.id 
                -- AND acc.account_type = 'Saving' 
                -- AND acc.scheme_json->>'$.is_security' = FALSE 
                -- AND acc.ModeOfOperation = 'Self'
                
            LEFT JOIN branches br ON acc.branch_id = br.id
            LEFT JOIN accounts dr ON dr.AccountNumber = CONCAT(br.Code, ' ${BRANCH_TDS_ACCOUNT} ') AND dr.branch_id = acc.branch_id
            WHERE att.created_at >= '${financialYearStartDate}'
                AND att.created_at < '${financialYearEndDate}'
            GROUP BY att.agent_id,att.related_branch_id,
            HAVING SUM(att.total_commission) < 15000;

            
            -- INSERT INTO TempAgentTDSRevertYearlyClosing
            --    SELECT
            --        NULL AS id,
            --        '${onDate}' AS on_date,
            --        acc.branch_id,
            --        br.Code AS branch_code,
            --        ${transactionInterestPostingTypeId} AS transaction_tds_revert_type_id,
--
            --        at.agent_id AS agent_id,
            --        ag.code_no AS agent_code,
            --        ag.created_at AS agent_created_at,
            --        m.name AS agent_member_name,
--
            --        acc.id AS sb_account_id,
            --        acc.AccountNumber AS sb_AccountNumber,
            --        acc.scheme_id AS sb_scheme_id,
            --        acc.scheme_name AS sb_scheme_name,
            --        acc.scheme_type AS sb_scheme_type,
            --        acc.scheme_sub_type AS sb_scheme_sub_type,
            --        acc.scheme_json->>'$.balance_sheet_id' AS sb_balance_sheet_id,
--
            --        dr.id AS dr_account_id,
            --        dr.AccountNumber AS dr_AccountNumber,
            --        dr.created_at AS dr_created_at,
            --        dr.scheme_id AS dr_scheme_id,
            --        dr.scheme_name AS dr_scheme_name,
            --        dr.scheme_type AS dr_scheme_type,
            --        dr.scheme_sub_type AS dr_scheme_sub_type,
            --        dr.scheme_json->>'$.balance_sheet_id' AS dr_balance_sheet_id,
--
            --        SUM(at.total_commission) AS totalCommission,
            --        SUM(at.tds) AS totalTDS,
            --        SUM(at.net_commission) AS totalNetCommission,
            --        '' AS narration
--
            --    FROM agent_tds at
            --    LEFT JOIN agents ag ON at.agent_id = ag.id
            --    LEFT JOIN accounts acc ON ag.account_id = acc.id
            --    LEFT JOIN members m ON ag.member_id = m.id
            --    LEFT JOIN branches br ON acc.branch_id = br.id
            --    LEFT JOIN accounts dr ON dr.AccountNumber = CONCAT(br.Code, ' ${BRANCH_TDS_ACCOUNT} ') AND dr.branch_id = acc.branch_id
            --    WHERE at.created_at >= '${financialYearStartDate}'
            --   -- AND at.created_at < '${onDate}'
            --   AND at.created_at < '${financialYearEndDate}'
            --    GROUP BY at.agent_id
            --    HAVING SUM(at.total_commission) < 15000;

            -- step 1 - Update Narrations
            UPDATE TempAgentTDSRevertYearlyClosing 
            SET narration = CONCAT('TDS Revert entry for ', ' ', agent_member_name)
            WHERE  on_date = '${onDate}';
 
           `;

        await this.sequelize.query(sql, { transaction });
        // if (!previousData.modelInstance.dry_run) {
        await this.sequelize.query(
            `CALL ProcessAgentTdsRevertTransactionsYearly('${onDate}')`,
            {
                transaction,
            },
        );
        // }
        return previousData;
    }
}
