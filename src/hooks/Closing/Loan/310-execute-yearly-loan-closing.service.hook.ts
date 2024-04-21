import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import DDSAccount from '../../../models/Accounts/DDS/DDSAccount';
import { UserDTO } from '../../../dto/user-token.dto';
import { ClosingYearlyDto } from '../closing-yearly.dto';
import { HookNames } from 'src/dto/Hooks';

@Hook(HookNames.BRANCH_LOAN_YEARLY_CLOSING)
@Injectable()
export class YearlyLoanInterestPosting extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<
            DDSAccount,
            ClosingYearlyDto,
            UserDTO
        >,
    ): Promise<any> {
        return previousData;
    }
}
