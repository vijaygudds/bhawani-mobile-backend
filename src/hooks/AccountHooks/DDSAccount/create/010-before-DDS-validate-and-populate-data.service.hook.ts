import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_CODE, ACCOUNT_TYPE_DDS } from 'src/dto/constants';
import { DDSAccountCreateDataDTO } from './DDS-account-create.dto';

@Injectable()
export class ValidateDDSAccountData extends BaseHook {
    priority = 1;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            DDSAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<DDSAccountCreateDataDTO, UserDTO>> {
        previousData.data.staff_id = previousData.user.id;
        previousData.data.PAndLGroup = ACCOUNT_TYPE_DDS;
        previousData.data.Group = ACCOUNT_TYPE_DDS;

        previousData.data.AccountNumber =
            await this.accountService.getNewAccountNumber(
                previousData.user.branch.id,
                ACCOUNT_TYPE_DDS,
                ACCOUNT_CODE.DDS,
                transaction,
            );

        const accountDataDto = await this._validateData(
            previousData.data,
            DDSAccountCreateDataDTO,
        );

        if (!previousData.files || previousData.files.length === 0) {
            throw new ValidationException({
                signature_file: ['File is required'],
            });
        }

        return { ...previousData, data: accountDataDto };
    }
}
