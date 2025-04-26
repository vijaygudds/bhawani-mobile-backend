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
    BRANCH_AND_DIVISIONS,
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
export class YearlyGeneralClosingForMemberForm60 extends BaseHook {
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
        await this._validateData(previousData.data, ClosingDailyDTO);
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
            SET @financial_year_start = '${financialYearStartDate}';
            SET @financial_year_end = '${financialYearEndDate}';

            -- SET SESSION sql_mode=(SELECT REPLACE(@@sql_mode,'ONLY_FULL_GROUP_BY',''));
            
            INSERT INTO TempRemoveMemberForm60YearlyClosing
            SELECT
                NULL AS id,
                '${onDate}' AS on_date,
                m.id AS member_id,
                m.member_no AS member_no,
                m.name AS member_name,
                m.FatherName AS member_father_name,
                m.CurrentAddress AS member_current_address,
                m.PermanentAddress AS member_permanent_address,
                acc.AccountNumber AS member_sm_account,
                m.PhoneNos AS member_phone_no_1,
                m.PhoneNo1 AS member_phone_no_2,
                m.PhoneNo2 AS member_phone_no_3,
                m.PanNo AS member_pan_no,
                m.FilledForm60 AS member_form60,
                m.Form60FillingDate AS member_form60_date,
                m.is_active AS member_active_status,
                m.purpose AS member_purpose,
                0 AS new_form60_status,
                NULL AS new_form60_date

                

            FROM members m
            LEFT JOIN accounts acc ON acc.member_id = m.id 
                WHERE acc.account_type ='SM'
            ;

            -- -- step 1 - Update Narrations
            -- UPDATE TempAgentTDSRevertYearlyClosing 
            -- SET narration = CONCAT(
            --     'Being TDS Amount Revert for ( BCCSAG- ', agent_code , ' ) In Agent Saving Account, ',
            --     sb_AccountNumber,
            --     ' As Per TDS Rule Not Covered in F.Y ',
            --     YEAR('${financialYearStartDate}') - 2000, -- Extract the last two digits of the year
            --     '-',
            --     YEAR('${financialYearEndDate}') - 2000 -- Extract the last two digits of the year
            -- )
            -- WHERE on_date = '${onDate}';
 
           `;
        const updateMemberData: string = `
           UPDATE members m
           JOIN TempRemoveMemberForm60YearlyClosing tfadc ON m.id = tfadc.member_id
           SET m.FilledForm60 = tfadc.new_form60_status,
               m.Form60FillingDate = tfadc.new_form60_date
           WHERE tfadc.on_date = '${onDate}'    
               ;
       `;

        await this.sequelize.query(sql, { transaction });
        await this.sequelize.query(updateMemberData, {
            transaction,
        });
        // // if (!previousData.modelInstance.dry_run) {
        // await this.sequelize.query(
        //     `CALL ProcessAgentTdsRevertTransactionsYearly('${onDate}')`,
        //     {
        //         transaction,
        //     },
        // );
        // await this.sequelize.query(
        //     `CALL ProcessAgentTdsRevertTransactionsYearlyPart1('${onDate}')`,
        //     {
        //         transaction,
        //     },
        // );
        // await this.sequelize.query(
        //     `CALL ProcessAgentTdsRevertTransactionsYearlyPart2('${onDate}')`,
        //     {
        //         transaction,
        //     },
        // );

        return previousData;
    }
}
