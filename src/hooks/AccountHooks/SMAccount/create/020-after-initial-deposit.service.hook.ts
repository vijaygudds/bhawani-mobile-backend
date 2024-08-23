import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import SMAccount from '../../../../models/Accounts/SM/SMAccount';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { SMAccountDataDTO } from './sm-account-create.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { SPACE, TRA_SM_ACCOUNT_DEPOSIT_ENTRY } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';

@Injectable()
export class DepositInitialAmountInSMAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<SMAccount, SMAccountDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<SMAccount, SMAccountDataDTO>> {
        await this._validateData(previousData.data, SMAccountDataDTO);

        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        const deposit_record = {
            id: previousData.modelInstance.id,
            Amount: previousData.data.Amount,
            debit_account: {
                id: debitAccount.id,
                AccountNumber: debitAccount.AccountNumber,
            },
            narration: `${TRA_SM_ACCOUNT_DEPOSIT_ENTRY} In ${previousData.modelInstance.AccountNumber}`,
            transaction_reference_type: 'cash',
            transaction_reference: ' ',
        };

        await this.qnatkControllerService.executeAction<UserDTO>(
            'SMAccount',
            'deposit',
            deposit_record,
            previousData.user,
            false,
            transaction,
        );
        return previousData;
    }
}
