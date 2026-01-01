import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class ExecuteOtherAmountTransitionForAccountHook extends BaseHook {
    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        const allDebitAccounts = [];
        const allCreditAccounts = [];
        // throw new Error('execution');
        // let totalDebitAmount = 0;
        // let totalCreditAmount = 0;
        // Iterate through each item in the 'items' array
        for (const item of previousData.data.items) {
            const debitAccount = item.debitAccount;
            const creditAccount = item.creditAccount;
            // totalDebitAmount += item.debit_amount;
            // totalCreditAmount += item.credit_amount;

            // Collect debit accounts
            if (debitAccount) {
                allDebitAccounts.push(debitAccount);
            }

            // Collect credit accounts
            if (creditAccount) {
                allCreditAccounts.push(creditAccount);
            }
        }

        const trans = this.transactionService.createNewTransaction(
            // previousData.data.transaction_type_id,
            94,
            previousData.user.branch_id,
            previousData.data.narration,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            0,
            'cash',
            '',
        );
        for (const drAccount of allDebitAccounts) {
            await trans.addDebitAccount(
                drAccount.AccountNumber,
                drAccount.debit_amount,
            );
        }
        for (const crAccount of allCreditAccounts) {
            await trans.addCreditAccount(
                crAccount.AccountNumber,
                crAccount.credit_amount,
            );
        }
        await trans.execute();
        return previousData;
    }
}
