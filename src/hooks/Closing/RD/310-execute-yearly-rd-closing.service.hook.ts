import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { ClosingYearlyDto } from '../closing-yearly.dto';
import { HookNames } from 'src/dto/Hooks';
import Closing from '../../../models/Closing';
import { TransactionService } from '../../../transaction/transaction.service';
import {
    INTEREST_PAID_ON,
    TRA_INTEREST_POSTING_IN_RECURRING,
} from '../../../dto/constants';

@Hook(HookNames.BRANCH_RD_YEARLY_CLOSING)
@Injectable()
export class YearlyRDInterestPosting extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingYearlyDto, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        return previousData;
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;

        const transactionTypeId =
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_RECURRING,
            );

        const financialYear =
            previousData.user.workingDate.getFinancialYear('both');
        const financialYearStartDate = financialYear.startDate;
        const financialYearEndDate = financialYear.endDate;

        const sql = `

        -- Step 1: Calculate interest for each MIS account
        -- Assuming financialYearStartDate and financialYearEndDate are the financial year boundaries
        SET @on_date = '${onDate}';
        SET @branch_id = ${branch_id};
        
        SET @financial_year_start = '${financialYearStartDate}';
        SET @financial_year_end = '${financialYearEndDate}';
        
        INSERT INTO TempRDYearlyInterestData
        SELECT
            NULL AS id,
            '${onDate}' AS on_date,
            ${transactionTypeId} as transaction_type_id,
            acc.branch_id,
            br.Code AS branch_code,
            acc.id AS cr_account_id,
            acc.AccountNumber as cr_AccountNumber,
            acc.scheme_id as cr_scheme_id,
            acc.scheme_name as cr_scheme_name,
            acc.scheme_type as cr_scheme_type,
            acc.scheme_sub_type as cr_scheme_sub_type,
            acc.scheme_json->>'$.balance_sheet_id' as cr_balance_sheet_id,
            MAX(da.id) as dr_account_id,
            MAX(da.AccountNumber) as dr_account_AccountNumber,
            MAX(da.scheme_id) as dr_scheme_id,
            MAX(da.scheme_name) as dr_scheme_name,
            MAX(da.scheme_type) as dr_scheme_type,
            MAX(da.scheme_sub_type) as dr_scheme_sub_type,
            MAX(da.scheme_json->>'$.balance_sheet_id') as dr_balance_sheet_id,
            (SUM(CASE WHEN prm.PaidOn IS NOT NULL AND prm.PaidOn BETWEEN @financial_year_start AND @financial_year_end THEN prm.Amount ELSE 0 END) * acc.scheme_json->>'$.Interest' / 
            CASE acc.scheme_json->>'$.PremiumMode'
                WHEN 'Y' THEN 100
                ELSE 1200
            END) AS interest_amount
            -- (SUM(CASE 
            --     WHEN COALESCE(prm.PaidOn, prm.DueDate) BETWEEN @financial_year_start AND @financial_year_end THEN prm.Amount 
            --     ELSE 0 
            -- END) * acc.scheme_json->>'$.Interest' / 
            --     CASE acc.scheme_json->>'$.PremiumMode'
            --         WHEN 'Y' THEN 100
            --         ELSE 1200
            --     END) AS interest_amount
        FROM accounts acc
        INNER JOIN branches br ON acc.branch_id = br.id
        INNER JOIN premiums prm ON acc.id = prm.account_id
        LEFT JOIN accounts da ON da.AccountNumber = CONCAT(br.Code, ' ${INTEREST_PAID_ON} ',acc.scheme_name) AND da.branch_id = acc.branch_id
        WHERE acc.account_type = 'Recurring' 
            AND acc.MaturedStatus = 0 
            AND acc.ActiveStatus = 1 
            AND acc.branch_id = @branch_id
           -- AND acc.created_at <= @on_date
            AND prm.DueDate BETWEEN @financial_year_start AND @financial_year_end
        GROUP BY acc.id;

        `;

        await this.sequelize.query(sql, { transaction });

        // if (!previousData.modelInstance.dry_run) {
        await this.sequelize.query(
            `CALL ProcessRDInterestPostingYearly('${onDate}')`,
            { transaction },
        );
        // }
        return previousData;
    }
}
