import { Injectable } from '@nestjs/common';

import {
    BeforeHookParams,
    BeforeHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction, where } from 'sequelize';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { ACCOUNT_TYPE_LOAN, SPACE } from 'src/dto/constants';
import { PendingLoanAccountCreateDataDTO } from './Pending-Loan-account-create.dto';
import { v4 as uuidv4 } from 'uuid';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { TransactionService } from 'src/transaction/transaction.service';
import { Op } from 'sequelize';

@Injectable()
export class beforeCreateCheckExistingSLAccountLimit extends BaseHook {
    priority = 1;

    constructor(
        private accountService: AccountService,
        private transactionService: TransactionService,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any, UserDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any, UserDTO>> {
        console.log('Before Pending Check SL', previousData.data);
        if (previousData.data.account_type === 'Loan Against Deposit') {
            const LoanFromAmount: number = await this.rowModel.sum('amountCr', {
                where: {
                    account_id: previousData.data.LoanAgainstAccount_id,

                    transaction_type_id: { [Op.in]: [10, 9, 20] },
                },
                transaction,
            });

            const prevousLoanAccount = await this.accountModel.findAll({
                attributes: [
                    'id',
                    'AccountNumber',
                    'Amount',
                    'account_type',
                    'CurrentBalanceCr',
                    'CurrentBalanceDr',
                    'ActiveStatus',
                ],
                where: {
                    LoanAgainstAccount_id:
                        previousData.data.LoanAgainstAccount_id,
                    ActiveStatus: true,
                },
                transaction,
            });
            let takenLoanAmount = 0;
            for (const loan of prevousLoanAccount) {
                console.log('prevousLoanAccount', loan.id);
                takenLoanAmount += loan.Amount;
            }
            const schemeLoanPercentage =
                previousData.data.scheme_json.percent_loan_on_deposit;
            const availableLoanAmountAccordingScheme =
                (schemeLoanPercentage / 100) * LoanFromAmount;

            const availableLoanAmount =
                availableLoanAmountAccordingScheme - takenLoanAmount;

            console.log('loanAgainstModel===  ', LoanFromAmount);
            console.log('takenLoanAmount  == ', takenLoanAmount);
            console.log(
                'availableLoanAmount  == ',
                availableLoanAmountAccordingScheme,
            );
            console.log('availableLoanAmount  == ', availableLoanAmount);
            if (previousData.data.Amount > availableLoanAmount) {
                throw new ValidationException({
                    Amount: [
                        'Not Allow Your LoanAgainst Account Amount Availability Only ' +
                            SPACE +
                            availableLoanAmount,
                    ],
                });
            }
        }
        // throw new Error('Not implemented');

        return previousData;
    }
}
