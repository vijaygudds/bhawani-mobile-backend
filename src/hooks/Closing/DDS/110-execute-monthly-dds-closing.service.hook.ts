import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingMonthlyDto } from '../closing-monthly.dto';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import Closing from '../../../models/Closing';
import { HookNames } from 'src/dto/Hooks';

@Hook(HookNames.BRANCH_DDS_MONTHLY_CLOSING)
@Injectable()
export class MonthlyDDSClosingUpdatePaidOn extends BaseHook {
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
        const sql = `
            SET @on_date = '${onDate}';
            SET @branch_id = ${branch_id};
    
            -- Update the PaidOn date for premiums due this month for DDS2 accounts
            -- UPDATE premiums p
            -- INNER JOIN accounts a ON p.account_id = a.id
            -- SET p.PaidOn = CASE
            --     WHEN p.DueDate <= @on_date AND a.account_type = 'DDS' AND a.scheme_json->>'$.PremiumMode' = 'M' THEN @on_date
            --     ELSE p.PaidOn
            -- END
            -- WHERE a.account_type = 'DDS' AND a.branch_id = @branch_id AND p.DueDate <= LAST_DAY(@on_date) AND a.scheme_json->>'$.PremiumMode' = 'M';
            
            
            -- INSERT INTO TempDDSMonthlyClosing
            -- SELECT
            --     NULL AS id,
            --     a.id as account_id,
            --     a.AccountNumber,
            --     p.DueDate,
            --     p.PaidOn,
            --     p.Paid,
            --     p.Amount,
            --     p.id AS premium_id,
            --     a.branch_id,
            --     a.scheme_json->>'$.PremiumMode' AS PremiumMode,
            --     a.account_type,
            --     @on_date AS on_date
            -- FROM premiums p
            -- INNER JOIN accounts a ON p.account_id = a.id
            -- WHERE a.account_type = 'DDS' AND a.branch_id = @branch_id AND p.DueDate <= LAST_DAY(@on_date) AND a.scheme_json->>'$.PremiumMode' = 'M';
            
        `;
        await this.sequelize.query(sql, { transaction });
        return previousData;
    }
}
