import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import { SPACE } from 'src/dto/constants';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Account from 'src/models/Account';
import { AccountService } from 'src/account/account.service';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class BeforeCreateDDSAccountCheckMinimumBalanceOfDebitAccount extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        private accountService: AccountService,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<Account, any, UserDTO>,
        transaction: Transaction,
    ) {
        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        if (debitAccount.account_type === 'Saving') {
            //     return previousData;
            // }
            // const debit_account = await this.accountModel.findOne({
            //     where: {
            //         id: previousData.data.debit_account.id,
            //     },
            //     transaction,
            // });

            console.log('previousData.debit Account===>  ', debitAccount);
            const from_date = previousData.user.workingDate
                .addDays(1)
                .toString();
            // const to_date = this.helperService
            //     .dateSystem(previousData.data.to_date)
            //     .addDays(1)
            //     .toString();
            // console.log('debit_account', debit_account);

            const openingTransactionCr = await this.accountTransactionRow.sum(
                'amountCr',
                {
                    where: {
                        account_id: debitAccount.id,
                        created_at: {
                            [Op.lt]: from_date,
                        },
                    },
                    transaction,
                },
            );

            console.log('Transaction CR===>', openingTransactionCr);
            const openingTransactionDr = await this.accountTransactionRow.sum(
                'amountDr',
                {
                    where: {
                        account_id: debitAccount.id,
                        created_at: {
                            [Op.lt]: from_date,
                        },
                    },
                    transaction,
                },
            );
            console.log('Transaction DR===>', openingTransactionDr);

            // const accountTransactions = await this.accountTransactionRow.findAll({
            //     where: {
            //         account_id: account.id,
            //         created_at: {
            //             [Op.gte]: from_date,
            //             [Op.lt]: to_date + ' 23:59:59',
            //         },
            //     },
            // });
            const openingBalanceCr: number =
                parseFloat(debitAccount.OpeningBalanceCr) +
                openingTransactionCr;
            const openingBalanceDr: number =
                parseFloat(debitAccount.OpeningBalanceDr) +
                openingTransactionDr;
            const balance: number = openingBalanceCr - openingBalanceDr;
            console.log(
                'previousData.data.Amount===>',
                previousData.data.Amount,
            );
            console.log(
                'previousData.data.initial_opening_amount===>',
                previousData.data.initial_opening_amount,
            );
            console.log('deposit CR===>', debitAccount.OpeningBalanceCr);
            console.log('deposit DR===>', debitAccount.OpeningBalanceDr);
            console.log('deposit balance===>', balance);
            // throw new Error('test');
            // if (balance < previousData.data.initial_opening_amount) {
            //     throw new ValidationException({
            //         debit_account: [
            //             'Insufficient Balance in' +
            //                 SPACE +
            //                 debitAccount.AccountNumber +
            //                 SPACE +
            //                 'Available Balance is ' +
            //                 balance,
            //         ],
            //     });
            // }
            console.log(
                'previousData.data.debit_account.scheme_json.MinLimit===>',
                debitAccount.scheme_json.MinLimit,
            );
            const deactivated = JSON.parse(
                previousData.data.deactivatedSavingAccount.toLowerCase(),
            );

            console.log(
                'previousData.data.deactivatedSavingAccount===>',
                deactivated,
                typeof deactivated,
            );
            const minLimit =
                debitAccount?.scheme_json?.MinLimit != null
                    ? Number(debitAccount.scheme_json.MinLimit)
                    : 0;
            // let amount = Number(
            //     parseFloat(previousData.data.Amount) + minLimit,
            // );
            let amount = Number(
                parseFloat(previousData.data.initial_opening_amount) + minLimit,
            );
            if (deactivated) {
                // throw new Error('in');
                amount = parseFloat(previousData.data.initial_opening_amount);
                await this.qnatkControllerService.executeAction<UserDTO>(
                    'Account',
                    'swapactive',
                    debitAccount,
                    previousData.user,
                    false,
                    transaction,
                );
            }
            console.log('amount===>', amount, typeof amount);

            if (balance < amount) {
                throw new ValidationException({
                    debit_account: [
                        'Insufficient Balance in' +
                            SPACE +
                            debitAccount.AccountNumber +
                            SPACE +
                            'Available Balance is ' +
                            balance +
                            ' ( MinLimit is ' +
                            minLimit +
                            ')',
                    ],
                });
            }
        }
        // throw new Error('DDS create');

        return previousData;
        // transactions: accountTransactions,
    }
}
