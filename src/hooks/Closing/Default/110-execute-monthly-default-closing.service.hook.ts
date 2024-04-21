import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingMonthlyDto } from '../closing-monthly.dto';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import Closing from '../../../models/Closing';
import { HookNames } from '../../../dto/Hooks';

@Hook(HookNames.BRANCH_DEFAULT_MONTHLY_CLOSING)
@Injectable()
export class MonthlySBCAClosingUpdatePaidOn extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingMonthlyDto, UserDTO>,
    ): Promise<any> {
        return previousData;
    }
}
