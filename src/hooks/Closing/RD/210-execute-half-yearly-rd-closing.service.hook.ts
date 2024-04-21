import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import RDAccount from 'src/models/Accounts/RD/RDAccount';

@Hook(HookNames.BRANCH_RD_HALF_YEARLY_CLOSING)
@Injectable()
export class HalfYearlyRDCLosingCreateTempTables extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<RDAccount, ClosingDailyDTO, UserDTO>,
    ): Promise<any> {
        return previousData;
    }
}
