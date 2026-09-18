import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import {
    CASH_ACCOUNT,
    SPACE,
    TRA_DEFAULT_ACCOUNT_DEPOSIT_ENTRY,
    TRA_DEPOSIT_TRANSFER,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultAccountDepositDataDTO } from './default-account-deposit.dto';

@Injectable()
export class validateDefaultAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >
    > {
        // console.log('previousData-General-GSTdeposit  030 file=> ');
        if (
            !previousData.data.gstEntry &&
            previousData.data.staff === undefined
        ) {
            // throw new Error('file 030');
            console.log('previousData-deposit => ', previousData.data);
            // if (typeof previousData.data.debit_account === 'string') {
            //     previousData.data.debit_account = JSON.parse(
            //         previousData.data.debit_account,
            //     );
            // }
            // await this._validateData(
            //     previousData.data,
            //     DefaultAccountDepositDataDTO,
            // );
            let transactionType = TRA_DEFAULT_ACCOUNT_DEPOSIT_ENTRY;
            if (previousData.data.TransferMode)
                transactionType = TRA_DEPOSIT_TRANSFER;
            console.log(
                'previousModelInstance-deposit => ',
                previousData.modelInstance,
            );
            const narration = previousData.data.narration
                ? previousData.data.narration
                : transactionType;

            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    transactionType,
                ),
                previousData.user.branch_id,
                narration,
                previousData.user.workingDate.toString(false),
                previousData.user.id,
                false,
                transaction,
                previousData.modelInstance.id,
                previousData.data.transaction_reference_type,
                previousData.data.transaction_reference,
            );
            // const debitAccount =
            //     await this.accountService.getAccountByAccountNumber(
            //         previousData.user.branch.Code + CASH_ACCOUNT,
            //         transaction,
            //     );
            await trans.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                previousData.data.Amount,
            );
            await trans.addDebitAccount(
                previousData.data.debit_account.AccountNumber,
                previousData.data.Amount,
            );
            // await trans.addDebitAccount(
            //     previousData.user.branch.Code + SPACE + CASH_ACCOUNT,
            //     previousData.data.Amount,
            // );
            previousData.data.transaction_uuid = trans.uuid;
            previousData.data.transaction_id = await trans.execute();
        }
        return previousData;
    }
}
