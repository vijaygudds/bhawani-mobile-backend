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
export class ValidatePreMatureInfoDDSAccountData extends BaseHook {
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
        console.log('premature info', previousData);
        const pre_info =
            await this.accountService.calculateRDANDDDSPrematureInfo(
                previousData.user.workingDate.getDate(),
                false,
                previousData.modelInstance,
                previousData,
                false,
                TRA_INTEREST_POSTING_IN_RECURRING,
                0,
                transaction,
            );
        console.log('preMature  ===', pre_info);
        // throw new Error('sdfsdlfjflfjdlfj');
        // return pre_info;
        return {
            success: true,
            prematureDetails: pre_info,
            message: 'Premature info retrieved successfully',
        };
    }
}
