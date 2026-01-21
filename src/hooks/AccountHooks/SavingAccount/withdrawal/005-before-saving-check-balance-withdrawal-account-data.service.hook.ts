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
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class CheckMinimumBalanceOfWithdrawalInSavingAccountData extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<SavingAccount, any, UserDTO>,
        transaction: Transaction,
    ) {
        // if (previousData.data.debit_account.scheme_type != 'SavingAndCurrent') {
        //     return previousData;
        // }
        // const debit_account = await this.accountModel.findOne({
        //     where: {
        //         id: previousData.data.debit_account.id,
        //     },
        //     transaction,
        // });
        console.log(
            'previousData.modelInstance===>  ',
            previousData.modelInstance,
        );
        const from_date = previousData.user.workingDate.addDays(1).toString();
        // const to_date = this.helperService
        //     .dateSystem(previousData.data.to_date)
        //     .addDays(1)
        //     .toString();
        // console.log('debit_account', debit_account);

        const openingTransactionCr = await this.accountTransactionRow.sum(
            'amountCr',
            {
                where: {
                    account_id: previousData.modelInstance.id,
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
                    account_id: previousData.modelInstance.id,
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
            parseFloat(previousData.modelInstance.OpeningBalanceCr) +
            openingTransactionCr;
        const openingBalanceDr: number =
            parseFloat(previousData.modelInstance.OpeningBalanceDr) +
            openingTransactionDr;
        const balance: number = openingBalanceCr - openingBalanceDr;
        console.log(
            'deposit CR===>',
            previousData.modelInstance.OpeningBalanceCr,
        );
        console.log(
            'deposit DR===>',
            previousData.modelInstance.OpeningBalanceDr,
        );
        console.log('deposit balance===>', balance);
        // throw new Error('test');
        const minLimit =
            previousData.modelInstance?.scheme_json?.MinLimit != null
                ? Number(previousData.modelInstance?.scheme_json?.MinLimit)
                : 0;
        let amount = previousData.data.Amount + minLimit;
        if (previousData.data.deactivatedSavingAccount) {
            amount = previousData.data.Amount;
            previousData.modelInstance.ActiveStatus = false;
            await this.qnatkControllerService.executeAction<UserDTO>(
                'Account',
                'swapactive',
                previousData.modelInstance,
                previousData.user,
                false,
                transaction,
            );
        }

        if (balance < amount) {
            throw new ValidationException({
                withdraw_from_account: [
                    'Insufficient Balance in' +
                        SPACE +
                        previousData.modelInstance.AccountNumber +
                        SPACE +
                        'Available Balance is ' +
                        balance +
                        ' ( MinLimit is ' +
                        minLimit +
                        ')',
                ],
            });
        }

        // if (previousData.data.credit_account.scheme_name === 'Cash Account' && amount > 30000 ) {
        //     throw new ValidationException({
        //         withdraw_from_account: [
        //             'Insufficient Balance in' +
        //                 SPACE +
        //                 previousData.modelInstance.AccountNumber +
        //                 SPACE +
        //                 'Available Balance is ' +
        //                 balance,
        //         ],
        //     });
        // }
        // console.log('credit_account', previousData.data.credit_account);
        // throw new Error('test');
        return previousData;
        // transactions: accountTransactions,
    }
}
