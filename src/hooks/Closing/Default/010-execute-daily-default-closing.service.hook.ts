import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';

@Hook(HookNames.BRANCH_DEFAULT_DAILY_CLOSING)
@Injectable()
export class DailyDefaultClosing extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingDailyDTO, UserDTO>,
    ): Promise<any> {
        return previousData;
    }
}
