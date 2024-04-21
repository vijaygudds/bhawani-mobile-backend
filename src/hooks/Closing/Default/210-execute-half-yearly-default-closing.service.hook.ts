import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import Closing from '../../../models/Closing';
import { HookNames } from 'src/dto/Hooks';
@Hook(HookNames.BRANCH_DEFAULT_HALF_YEARLY_CLOSING)
@Injectable()
export class HalfYearlySBCACLosingCreateTempTables extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingDailyDTO, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        return previousData;
    }
}
