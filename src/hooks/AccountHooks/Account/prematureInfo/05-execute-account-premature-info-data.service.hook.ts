import { Injectable } from '@nestjs/common';

import {
    ActionExecuteParams,
    AfterHookParams,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { PreMatureAccountDataDTO } from '../../premature-rd-account.dto';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import Scheme from 'src/models/Scheme';
import { InjectModel } from '@nestjs/sequelize';
import { MyDate } from 'src/helper/my-date';
import { TRA_INTEREST_POSTING_IN_RECURRING } from 'src/dto/constants';

@Injectable()
export class ValidatePreMatureInfoRDAccountData extends BaseHook {
    priority = 1;

    constructor(
        private accountService: AccountService,
        @InjectModel(Scheme)
        private scheme: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<
            RDAccount,
            PreMatureAccountDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<any> {
        // console.log('previousData ===  ', previousData.modelInstance);
        // previousData.data = await this._validateData(
        //     previousData.data,
        //     PreMatureAccountDataDTO,
        // );
        // const pre_info = await this.accountService.preMatureInfo(
        //     previousData.modelInstance,
        //     previousData.user,
        //     transaction,
        // );
        // console.log('pre_info  ===', pre_info);
        // const currentDate = new MyDate();
        // const pre_info = await this.accountService.preMature(
        //     previousData.user.workingDate.getDate(),
        //     false,
        //     previousData.modelInstance,
        //     previousData,
        //     false,
        //     TRA_INTEREST_POSTING_IN_RECURRING,
        //     0,
        //     transaction,
        // );
        // console.log('preMature  ===', pre_info);
        throw new Error('Main Account Action');
        // return pre_info;
        // return {
        //     success: true,
        //     prematureDetails: pre_info,
        //     message: 'Premature info retrieved successfully',
        // };
    }
}
