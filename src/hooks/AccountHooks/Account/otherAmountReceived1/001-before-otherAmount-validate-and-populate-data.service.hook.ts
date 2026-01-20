import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteWithFilesParams } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { SPACE } from 'src/dto/constants';
import { OtherAmountReceivedAccountTransactionDataDTO } from './otherAmount-accounts-trasnaction-dto';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';

@Injectable()
export class ValidateOtherAmountAccountTransactionData extends BaseHook {
    priority = 2;

    constructor(
        private accountService: AccountService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteWithFilesParams<
            Account,
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        if (typeof previousData.data.debit_account === 'string') {
            previousData.data.debit_account = JSON.parse(
                previousData.data.debit_account,
            );
        }
        await this._validateData(
            previousData.data,
            OtherAmountReceivedAccountTransactionDataDTO,
        );

        if (previousData.data.debit_account.scheme_type != 'SavingAndCurrent') {
            return previousData;
        }
        // console.log(
        //     'previousData.data.debit_account',
        //     previousData.data.debit_account,
        // );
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
        // console.log('debit_account', debit_account);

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

        const openingBalanceCr: number =
            parseFloat(debit_account.OpeningBalanceCr) + openingTransactionCr;
        const openingBalanceDr: number =
            parseFloat(debit_account.OpeningBalanceDr) + openingTransactionDr;
        const balance: number = openingBalanceCr - openingBalanceDr;
        console.log('deposit CR===>', debit_account.OpeningBalanceCr);
        console.log('deposit DR===>', debit_account.OpeningBalanceDr);
        console.log('deposit balance===>', balance);
        // throw new Error('test');

        if (balance < previousData.data.Amount) {
            throw new ValidationException({
                debit_account: [
                    'Insufficient Balance in' +
                        SPACE +
                        previousData.data.debit_account.AccountNumber +
                        SPACE +
                        'Available Balance is ' +
                        balance,
                ],
            });
        }
        // throw new Error('loan deposit');
        return previousData;
        // transactions: accountTransactions,
    }
}
