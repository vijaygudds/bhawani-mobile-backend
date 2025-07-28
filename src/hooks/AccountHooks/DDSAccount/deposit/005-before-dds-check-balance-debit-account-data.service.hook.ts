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
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class CheckMinimumBalanceOfDebitAccountInDDSAccountData extends BaseHook {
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
        previousData: BeforeActionExecuteParams<DDSAccount, any, UserDTO>,
        transaction: Transaction,
    ) {
        if (previousData.data.debit_account.scheme_type != 'SavingAndCurrent') {
            return previousData;
        }
        const debit_account = await this.accountModel.findOne({
            where: {
                id: previousData.data.debit_account.id,
            },
            transaction,
        });
        const from_date = previousData.user.workingDate.addDays(1).toString();
        // const to_date = this.helperService
        //     .dateSystem(previousData.data.to_date)
        //     .addDays(1)
        //     .toString();
        console.log('debit_account', debit_account);

        const openingTransactionCr = await this.accountTransactionRow.sum(
            'amountCr',
            {
                where: {
                    account_id: debit_account.id,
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
                    account_id: debit_account.id,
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
            parseFloat(debit_account.OpeningBalanceCr) + openingTransactionCr;
        const openingBalanceDr: number =
            parseFloat(debit_account.OpeningBalanceDr) + openingTransactionDr;
        const balance: number = openingBalanceCr - openingBalanceDr;
        console.log('deposit CR===>', debit_account.OpeningBalanceCr);
        console.log('deposit DR===>', debit_account.OpeningBalanceDr);
        console.log('deposit balance===>', balance);
        // throw new Error('test');
        // if (balance < previousData.data.Amount) {
        //     throw new ValidationException({
        //         debit_account: [
        //             'Insufficient Balance in' +
        //                 SPACE +
        //                 previousData.data.debit_account.AccountNumber +
        //                 SPACE +
        //                 'Available Balance is ' +
        //                 balance,
        //         ],
        //     });
        // }
        console.log(
            'previousData.data.debit_account.scheme_json.MinLimit===>',
            debit_account.scheme_json.MinLimit,
        );
        // const deactivated = JSON.parse(
        //     previousData.data.deactivatedSavingAccount.toLowerCase(),
        // );

        console.log(
            'previousData.data.deactivatedSavingAccount===>',
            previousData.data.deactivatedSavingAccount,
            typeof previousData.data.deactivatedSavingAccount,
        );
        const minLimit =
            debit_account?.scheme_json?.MinLimit != null
                ? Number(debit_account.scheme_json.MinLimit)
                : 0;
        let amount = Number(parseFloat(previousData.data.Amount) + minLimit);
        if (previousData.data.deactivatedSavingAccount) {
            // throw new Error('in');
            amount = parseFloat(previousData.data.Amount);
            await this.qnatkControllerService.executeAction<UserDTO>(
                'Account',
                'swapactive',
                debit_account,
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
                        debit_account.AccountNumber +
                        SPACE +
                        'Available Balance is ' +
                        balance +
                        ' ( MinLimit is ' +
                        minLimit +
                        ')',
                ],
            });
        }
        // throw new Error('dds deposit');
        return previousData;
        // transactions: accountTransactions,
    }
}
