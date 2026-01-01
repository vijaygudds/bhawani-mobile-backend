import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_CODE, ACCOUNT_TYPE_RECURRING } from 'src/dto/constants';
import { OtherAmountReceivedAccountTransactionDataDTO } from './otherAmount-accounts-trasnaction-dto';

@Injectable()
export class ValidateOtherAmountAccountTransactionData extends BaseHook {
    priority = 2;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        BeforeHookParamsWithFiles<
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >
    > {
        console.log('other Amount Received', previousData.data.items);
        await this._validateData(
            previousData.data,
            OtherAmountReceivedAccountTransactionDataDTO,
        );

        const allDebitAccounts = [];
        const allCreditAccounts = [];
        let totalDebitAmount = 0;
        let totalCreditAmount = 0;
        // Iterate through each item in the 'items' array
        for (const item of previousData.data.items) {
            console.log('totaldebitamount', totalDebitAmount);
            const debitAccount = item.debitAccount;
            const creditAccount = item.creditAccount;
            console.log(
                'item.debitAccount?.debit_amount,jlkkk',
                item.debitAccount?.debit_amount,
            );
            totalDebitAmount += item.debitAccount
                ? item.debitAccount.debit_amount
                : 0;
            totalCreditAmount += item?.creditAccount
                ? item?.creditAccount.credit_amount
                : 0;
            // console.log('debitAccount  ', debitAccount);
            // console.log('creditAcount  ', creditAccount);

            // Collect debit accounts
            if (debitAccount) {
                allDebitAccounts.push(debitAccount);
            }

            // Collect credit accounts
            if (creditAccount) {
                allCreditAccounts.push(creditAccount);
            }
        }
        // Round the total amounts to two decimal places
        totalDebitAmount = parseFloat(totalDebitAmount.toFixed(2));
        totalCreditAmount = parseFloat(totalCreditAmount.toFixed(2));
        // console.log('debit account  ', allDebitAccounts);
        // console.log('credit account  ', allCreditAccounts);
        console.log('totalcredit  ', totalCreditAmount);
        console.log('total debit  ', totalDebitAmount);

        // If either 'debitAccount' or 'creditAccount' is missing in all items, throw validation error
        if (allDebitAccounts.length === 0 || allCreditAccounts.length === 0) {
            throw new ValidationException({
                debitAccount: [
                    'Collectively, all Account must have at least one debitAccount and one creditAccount.',
                ],
            });
        }
        if (totalCreditAmount !== totalDebitAmount) {
            throw new ValidationException({
                credit_amount: ['Cr Dr Must be same '],
            });
        }
        // throw new Error('JV Data');
        // previousData.data.allDebitAccounts = allDebitAccounts;
        // previousData.data.allCreditAccounts = allCreditAccounts;
        return previousData;
    }
}
