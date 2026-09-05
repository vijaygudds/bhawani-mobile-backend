import { Injectable } from '@nestjs/common';

import {
    BeforeActionExecuteParams,
    BeforeActionExecuteWithFilesParams,
} from 'src/qnatk/src/dto/Hooks.dto';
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
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountArn } from 'aws-sdk/clients/organizations';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class CheckMinimumBalanceOfDebitAccountInLoanAccountData extends BaseHook {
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
        previousData: BeforeActionExecuteWithFilesParams<
            LoanAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        // console.log('previousData.debit account', previousData.data);
        // console.log('previousData.data.Amount', previousData.data.Amount);
        // console.log('previousData.data.Amount', previousData.data.penalty);
        if (typeof previousData.data.debit_account === 'string') {
            previousData.data.debit_account = JSON.parse(
                previousData.data.debit_account,
            );
        }
        console.log(
            'previousData.transaction_reference_type',
            previousData.data.transaction_reference_type,
        );
        console.log(
            'previousData.transaction_reference',
            previousData.data.transaction_reference,
        );
        console.log('previousData.narration', previousData.data.narration);
        previousData.data = await this._validateData(
            previousData.data,
            AccountDepositDataDTO,
        );
        // throw new Error('Running for Forclose');
        if (previousData.modelInstance.is_given_for_legal_process == true) {
            throw new ValidationException({
                Account: [
                    previousData.modelInstance.AccountNumber +
                        ' is In Legal Process Please Contact to Legal Department',
                ],
            });
        }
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
        // console.log(
        //     'previousData.data.debit_account.scheme_json.MinLimit===>',
        //     previousData.data.debit_account.scheme_json.MinLimit,
        // );
        const minLimit =
            debit_account?.scheme_json?.MinLimit != null
                ? Number(debit_account.scheme_json.MinLimit)
                : 0;
        let amount = previousData.data.Amount + minLimit;
        if (previousData.data.deactivatedSavingAccount) {
            amount = previousData.data.Amount;
            await this.qnatkControllerService.executeAction<UserDTO>(
                'Account',
                'swapactive',
                previousData.data.debit_account,
                previousData.user,
                false,
                transaction,
            );
        }

        if (balance < amount) {
            throw new ValidationException({
                debit_account: [
                    'Insufficient Balance in' +
                        SPACE +
                        previousData.data.debit_account.AccountNumber +
                        SPACE +
                        'Available Balance is ' +
                        balance +
                        ' ( MinLimit is ' +
                        minLimit +
                        ')',
                ],
            });
        }
        // throw new Error('loan deposit');
        return previousData;
        // transactions: accountTransactions,
    }
}
