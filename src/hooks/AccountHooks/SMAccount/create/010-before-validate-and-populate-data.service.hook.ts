import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { SMAccountDataDTO } from './sm-account-create.dto';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

@Injectable()
export class ValidateSMAccountData extends BaseHook {
    priority = 2;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<SMAccountDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<SMAccountDataDTO>> {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = 'Share Capital';
        previousData.data.Group = 'Share Capital';
        console.log('SM previousData', previousData);
        console.log('SM OLD Account Number', previousData.data.AccountNumber);
        previousData.data.AccountNumber =
            await this.accountService.getNewAccountNumber(
                0,
                'SM',
                'SM',
                transaction,
            );

        console.log('SM New Account Number', previousData.data.AccountNumber);
        const accountDataDto = await this._validateData(
            previousData.data,
            SMAccountDataDTO,
        );

        if (!previousData.files || previousData.files.length === 0) {
            throw new ValidationException({
                signature_file: ['File is required'],
            });
        }

        return { ...previousData, data: accountDataDto };
    }
}
