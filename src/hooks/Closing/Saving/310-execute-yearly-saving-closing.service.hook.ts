import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { ClosingYearlyDto } from '../closing-yearly.dto';
import { HookNames } from 'src/dto/Hooks';
import Closing from '../../../models/Closing';

@Hook(HookNames.BRANCH_SAVING_YEARLY_CLOSING)
@Injectable()
export class YearlySBCAInterestPosting extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingYearlyDto, UserDTO>,
    ): Promise<any> {
        return previousData;
    }
}
