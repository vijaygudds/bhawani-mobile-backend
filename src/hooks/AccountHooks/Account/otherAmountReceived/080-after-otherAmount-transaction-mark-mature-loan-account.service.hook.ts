import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { InjectModel } from '@nestjs/sequelize';
import { OtherAmountReceivedAccountTransactionDataDTO } from './otherAmount-accounts-trasnaction-dto';
import Account from 'src/models/Account';

@Injectable()
export class AfterOtherAmountTransactionCheckAndUpdateAccountStatus extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Account) private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            Account,
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            Account,
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >
    > {
        // console.log(
        //     'previousData.modelInstance.CurrentBalanceCr ',
        //     previousData.modelInstance.CurrentBalanceCr,
        // );
        // console.log(
        //     'previousData.modelInstance.CurrentBalanceDr ',
        //     previousData.modelInstance.CurrentBalanceDr,
        // );
        // console.log(
        //     'Diff  ',
        //     previousData.modelInstance.CurrentBalanceDr -
        //         previousData.modelInstance.CurrentBalanceCr,
        // );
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
        console.log('allDebitAccounts ', allDebitAccounts);
        for (const drAccount of allDebitAccounts) {
            try {
                const account = await this.accountModel.findOne({
                    where: { id: drAccount.id, scheme_type: 'Loan' },
                    transaction,
                });

                // console.log('account ===> ', account);
                if (account) {
                    const drBalance = account.CurrentBalanceDr;
                    const crBalance = account.CurrentBalanceCr;
                    const balance = drBalance - crBalance;
                    console.log('drBalance  ', drBalance);
                    console.log('crBalance  ', crBalance);
                    console.log('balance  ', balance);

                    if (balance === 0) {
                        console.log(' in if balance');
                        account.ActiveStatus = false;
                        account.inactive_date =
                            previousData.user.workingDate.getDate();
                        account.MaturedStatus = true;
                        await account.save({ transaction });
                    }
                }
            } catch (error) {
                console.error('Error updating account interest:', error);
                throw new Error('Error updating account interest');
            }
            console.log('drAccount', drAccount);
        }
        for (const crAccount of allCreditAccounts) {
            try {
                const account = await this.accountModel.findOne({
                    where: { id: crAccount.id, scheme_type: 'Loan' },
                    transaction,
                });

                // console.log('account ===> ', account);
                if (account) {
                    const drBalance = account.CurrentBalanceDr;
                    const crBalance = account.CurrentBalanceCr;
                    const balance = drBalance - crBalance;
                    console.log('drBalance  ', drBalance);
                    console.log('crBalance  ', crBalance);
                    console.log('balance  ', balance);

                    if (balance === 0) {
                        console.log(' in if balance');
                        account.ActiveStatus = false;
                        account.MaturedStatus = true;
                        await account.save({ transaction });
                    }
                }
            } catch (error) {
                console.error('Error updating account interest:', error);
                throw new Error('Error updating account interest');
            }
            console.log('crAccount', crAccount);
        }

        // throw new Error('loan account update not implemented');

        return previousData;
    }
}
