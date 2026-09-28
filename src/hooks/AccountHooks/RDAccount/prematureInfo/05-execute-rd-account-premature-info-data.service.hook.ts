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
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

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
        // console.log('premature info', previousData);
        // console.log('premature info', previousData.modelInstance);
        const lockStatus = previousData.modelInstance.LockingStatus;
        const lockType = previousData.modelInstance.locking_type;
        // Member Death
        // Member Death
        if (lockStatus && lockType === 'Member Death') {
            throw new ValidationException({
                pre_mature_account: [
                    'This Account is Locked Because Member is Death',
                ],
            });
        }
        // throw new Error('prematureInfo');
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
