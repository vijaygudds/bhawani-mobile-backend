import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingMonthlyDto } from '../closing-monthly.dto';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';

@Hook(HookNames.BRANCH_LOAN_MONTHLY_CLOSING)
@Injectable()
export class MonthlyLoanClosingUpdatePaidOn extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingMonthlyDto, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        // const sql = `
        //     SET @on_date = '${onDate}';
        //     SET @branch_id = ${branch_id};

        //     -- Update the PaidOn date for premiums due this month for DDS2 accounts
        //     UPDATE premiums p
        //     INNER JOIN accounts a ON p.account_id = a.id
        //     SET p.PaidOn = CASE
        //         WHEN p.DueDate <= @on_date AND a.account_type = 'DDS2' AND a.scheme_json->>'$.PremiumMode' = 'M' THEN @on_date
        //         ELSE p.PaidOn
        //     END
        //     WHERE a.account_type = 'DDS2' AND a.branch_id = @branch_id AND p.DueDate <= LAST_DAY(@on_date) AND a.scheme_json->>'$.PremiumMode' = 'M';
        // `;
        // await this.sequelize.query(sql, { transaction });
        return previousData;
    }
}
