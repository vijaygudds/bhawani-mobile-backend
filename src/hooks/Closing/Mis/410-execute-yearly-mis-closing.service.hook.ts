import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { ClosingYearlyDto } from '../closing-yearly.dto';
import { HookNames } from 'src/dto/Hooks';
import RDAccount from 'src/models/Accounts/RD/RDAccount';

@Hook(HookNames.BRANCH_MIS_YEARLY_CLOSING)
@Injectable()
export class YearlyMISInterestPosting extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<RDAccount, ClosingYearlyDto, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;
        const sql = `
        SET @on_date = '${onDate}';
        SET @branch_id = ${branch_id};

        -- do interest posting for all MIS Accounts.
        `;

        await this.sequelize.query(sql, { transaction });
        return previousData;
    }
}
