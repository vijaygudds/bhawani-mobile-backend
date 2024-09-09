import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { CurrentAccountCreateDataDTO } from './current-account-create.dto';
import { ACCOUNT_CODE, ACCOUNT_TYPE_CURRENT } from 'src/dto/constants';

@Injectable()
export class ValidateSMAccountData extends BaseHook {
    priority = 2;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            CurrentAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        BeforeHookParamsWithFiles<CurrentAccountCreateDataDTO, UserDTO>
    > {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = ACCOUNT_TYPE_CURRENT;
        previousData.data.Group = ACCOUNT_TYPE_CURRENT;

        previousData.data.AccountNumber =
            await this.accountService.getNewAccountNumber(
                previousData.user.branch.id,
                'Current',
                ACCOUNT_CODE.Current,
                transaction,
            );

        previousData.data = await this._validateData(
            previousData.data,
            CurrentAccountCreateDataDTO,
        );

        if (!previousData.files || previousData.files.length === 0) {
            throw new ValidationException({
                signature_file: ['File is required'],
            });
        }

        return previousData;
    }
}
