import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { UserDTO } from '../../../dto/user-token.dto';
import DDSAccount from '../../../models/Accounts/DDS/DDSAccount';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';

@Hook(HookNames.BRANCH_LOAN_HALF_YEARLY_CLOSING)
@Injectable()
export class HalfYearlyLoanCLosingCreateTempTables extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<DDSAccount, ClosingDailyDTO, UserDTO>,
    ): Promise<any> {
        return previousData;
    }
}
