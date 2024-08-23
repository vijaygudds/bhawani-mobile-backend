import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_CODE, ACCOUNT_TYPE_FIXED } from 'src/dto/constants';
import { FDAccountCreateDataDTO } from './FD-account-create.dto';

@Injectable()
export class ValidateFDAccountData extends BaseHook {
    priority = 1;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            FDAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<FDAccountCreateDataDTO, UserDTO>> {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = ACCOUNT_TYPE_FIXED;
        previousData.data.Group = ACCOUNT_TYPE_FIXED;

        previousData.data.AccountNumber =
            await this.accountService.getNewAccountNumber(
                previousData.user.branch.id,
                'FD',
                ACCOUNT_CODE.FD,
                transaction,
            );
        console.log('New AccpuntNUmber===> ', previousData.data.AccountNumber);
        const accountDataDto = await this._validateData(
            previousData.data,
            FDAccountCreateDataDTO,
        );

        if (!previousData.files || previousData.files.length === 0) {
            throw new ValidationException({
                signature_file: ['File is required'],
            });
        }

        return { ...previousData, data: accountDataDto };
    }
}
