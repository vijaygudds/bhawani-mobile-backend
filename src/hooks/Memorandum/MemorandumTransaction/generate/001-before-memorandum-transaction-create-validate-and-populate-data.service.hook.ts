import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemorandumTransactionRowDataDTO } from './transaction-row-create.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class ValidateMemorandumTransactionData extends BaseHook {
    priority = 1;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            MemorandumTransactionRowDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        BeforeHookParamsWithFiles<MemorandumTransactionRowDataDTO, UserDTO>
    > {
        // previousData.data.memorandum_type =
        //     previousData.data.memorandumTypes.value;
        console.log('previousData.data', previousData.data.memorandumTypes);
        // throw new Error('Memorandum Transaction');
        await this._validateData(
            previousData.data,
            MemorandumTransactionRowDataDTO,
        );
        return previousData;
    }
}
