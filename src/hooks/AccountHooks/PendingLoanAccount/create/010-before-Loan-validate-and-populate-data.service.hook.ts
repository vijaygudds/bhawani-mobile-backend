import { Injectable } from '@nestjs/common';

import {
    BeforeHookParams,
    BeforeHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_TYPE_LOAN } from 'src/dto/constants';
import { PendingLoanAccountCreateDataDTO } from './Pending-Loan-account-create.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ValidatePendingLoanAccountData extends BaseHook {
    priority = 2;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<PendingLoanAccountCreateDataDTO, UserDTO>> {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = ACCOUNT_TYPE_LOAN;
        previousData.data.Group = ACCOUNT_TYPE_LOAN;

        previousData.data.AccountNumber = uuidv4();
        console.log('Account_type => ', previousData.data.account_type);

        // previousData.data.extra_info = {
        //     loan_from_account: previousData.data.debit_account_id,
        //     joint_members: [],
        //     guarantors: [],
        //     sm_amount: previousData.data.Amount,
        // };

        const accountDataDto = await this._validateData(
            previousData.data,
            PendingLoanAccountCreateDataDTO,
        );

        // if (!previousData.files || previousData.files.length === 0) {
        //     throw new ValidationException({
        //         signature_file: ['File is required'],
        //     });
        // }

        return { ...previousData, data: accountDataDto };
    }
}
