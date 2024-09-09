import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { SavingAccountCreateDataDTO } from './saving-account-create.dto';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_CODE, ACCOUNT_TYPE_SAVING } from 'src/dto/constants';

@Injectable()
export class ValidateSavingAccountData extends BaseHook {
    priority = 2;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            SavingAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<SavingAccountCreateDataDTO, UserDTO>> {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = ACCOUNT_TYPE_SAVING;
        previousData.data.Group = ACCOUNT_TYPE_SAVING;

        previousData.data.AccountNumber =
            await this.accountService.getNewAccountNumber(
                previousData.user.branch.id,
                'Saving',
                ACCOUNT_CODE.Saving,
                transaction,
            );
        console.log('previousData for saving => ', previousData);
        const accountDataDto = await this._validateData(
            previousData.data,
            SavingAccountCreateDataDTO,
        );

        if (!previousData.files || previousData.files.length === 0) {
            throw new ValidationException({
                signature_file: ['File is required'],
            });
        }

        return { ...previousData, data: accountDataDto };
    }
}
