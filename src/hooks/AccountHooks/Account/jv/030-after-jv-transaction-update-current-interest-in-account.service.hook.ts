import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { JVAccountTransactionDataDTO } from './jv-accounts-trasnaction-dto';
import { UserDTO } from 'src/dto/user-token.dto';
import Account from 'src/models/Account';

@Injectable()
export class AfterJVTransactionUpdateManuallyPostInterestInRelatedAccount extends BaseHook {
    priority = 3;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        @InjectModel(Account) private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            Account,
            JVAccountTransactionDataDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterHookParamsWithFiles<Account, JVAccountTransactionDataDTO, UserDTO>
    > {
        const transactionTypeInterestArray = [
            14, 16, 17, 28, 29, 30, 32, 33, 35,
        ];
        console.log('after JV previousData.data', previousData.data);
        const allDebitAccounts = [];
        const allCreditAccounts = [];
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
        // if (
        //     transactionTypeInterestArray.includes(
        //         previousData.data.transaction_type_id,
        //     )
        // ) {
        // for (const crAccount of allCreditAccounts) {
        //     try {
        //         const account = await this.accountModel.findOne({
        //             where: { id: crAccount.id },
        //             transaction,
        //         });

        //         if (account) {
        //             account.CurrentInterest += crAccount.credit_amount;
        //             await account.save({ transaction });
        //         }
        //     } catch (error) {
        //         console.error('Error updating account interest:', error);
        //         throw new Error('Error updating account interest');
        //     }
        //     console.log('crAccount', crAccount);
        // }
        // }
        // throw new Error('vdlkjfldsf');

        return previousData;
    }
}
