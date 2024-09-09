import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';
import { BankODAccountLimitUpdate } from './odLimit-account.dto';

@Injectable()
export class UpdateODLimitInBankODAccountActionExecute extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        @InjectModel(DefaultAccount)
        private defaultAccount: typeof DefaultAccount,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            DefaultAccount,
            BankODAccountLimitUpdate,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // console.log('Prucase Data Debug ===>>>>> ', previousData.data);
        // console.log('Prucase Data Items ===>>>>> ', previousData.data.items);
        // previousData.data = await this._validateData(previousData.data);
        console.log('Update OD Limit', previousData.data);
        previousData.modelInstance.bank_account_limit =
            previousData.data.new_od_limit;
        await previousData.modelInstance.save({ transaction });
        // throw new Error('Invalid');
        return previousData;
    }
}
