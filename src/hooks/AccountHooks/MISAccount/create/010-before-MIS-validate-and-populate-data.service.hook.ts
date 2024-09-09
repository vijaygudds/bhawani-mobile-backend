import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_CODE, ACCOUNT_TYPE_FIXED } from 'src/dto/constants';
import { MisAccountCreateDataDTO } from './Mis-account-create.dto';

@Injectable()
export class ValidateMISAccountData extends BaseHook {
    priority = 1;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            MisAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<MisAccountCreateDataDTO, UserDTO>> {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = ACCOUNT_TYPE_FIXED;
        previousData.data.Group = ACCOUNT_TYPE_FIXED;

        previousData.data.AccountNumber =
            await this.accountService.getNewAccountNumber(
                previousData.user.branch.id,
                'MIS',
                ACCOUNT_CODE.MIS,
                transaction,
            );
        console.log(
            'Prevous Account number => ',
            previousData.data.AccountNumber,
        );
        const accountDataDto = await this._validateData(
            previousData.data,
            MisAccountCreateDataDTO,
        );

        if (!previousData.files || previousData.files.length === 0) {
            throw new ValidationException({
                signature_file: ['File is required'],
            });
        }

        return { ...previousData, data: accountDataDto };
    }
}
