import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { SPACE, TRA_FIXED_ACCOUNT_DEPOSIT } from 'src/dto/constants';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';
import { FDAccountCreateDataDTO } from './FD-account-create.dto';

@Injectable()
export class CreateDefaultTransactionFDAccountOnCreate extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            FDAccount,
            FDAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<FDAccount, FDAccountCreateDataDTO>> {
        await this._validateData(previousData.data, FDAccountCreateDataDTO);
        console.log('transaction', previousData.data);
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_FIXED_ACCOUNT_DEPOSIT,
            ),
            previousData.data.branch_id,
            'Initial Fixed Amount Deposit in ' +
                SPACE +
                previousData.data.AccountNumber,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
            previousData.data.transaction_reference_type,
            previousData.data.transaction_reference,
        );
        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        console.log('type of debit account => ', typeof debitAccount);
        console.log('debit_account_id => ', previousData.data.debit_account_id);
        await trans.addDebitAccount(
            debitAccount.AccountNumber,
            previousData.data.Amount,
        );
        console.log(
            'previousData.modelInstance.AccountNumber',
            previousData.modelInstance,
        );
        await trans.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );
        previousData.data.transaction_uuid = trans.uuid;
        previousData.data.transaction_id = await trans.execute();
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
