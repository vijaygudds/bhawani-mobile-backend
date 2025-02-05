import { Injectable } from '@nestjs/common';

import { BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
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
import { MyDate } from 'src/helper/my-date';
import Scheme from 'src/models/Scheme';

@Injectable()
export class beforeCreateCheckExistingSLAccountLimit extends BaseHook {
    priority = 1;

    constructor(
        private accountService: AccountService,
        private transactionService: TransactionService,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Scheme)
        private schemeModel: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any, UserDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any, UserDTO>> {
        console.log('Before Pending Check SL', previousData.data.scheme_json);
        if (previousData.data.account_type === 'Loan Against Deposit') {
            const LoanFromAmount: number = await this.rowModel.sum('amountCr', {
                where: {
                    account_id: previousData.data.LoanAgainstAccount_id,

                    transaction_type_id: { [Op.in]: [10, 9, 20] },
                },
                transaction,
            });
            const loanAgainstModel = await this.accountModel.findOne({
                where: { id: previousData.data.LoanAgainstAccount_id },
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
            const accountScheme = await this.schemeModel.findOne({
                where: { id: loanAgainstModel.scheme_id },
                transaction,
            });
            let takenLoanAmount = 0;
            for (const loan of prevousLoanAccount) {
                console.log('prevousLoanAccount', loan.id);
                takenLoanAmount += loan.Amount;
            }
            const schemeLoanPercentage = Number(
                accountScheme.percent_loan_on_deposit,
            );
            // const schemeLoanPercentage = Number(
            //     loanAgainstModel?.scheme_json.percent_loan_on_deposit,
            // );
            const CheckMonthForAvailabilityForLoan = Number(
                accountScheme.no_loan_on_deposit_till,
            );
            // const CheckMonthForAvailabilityForLoan = Number(
            //     loanAgainstModel.scheme_json.no_loan_on_deposit_till,
            // );
            const accountOpeningDate = loanAgainstModel.created_at;
            const workingDate = previousData.user.workingDate.toString();

            // Convert to MyDate instances
            const accountOpeningMyDate = new MyDate(accountOpeningDate);
            const workingDateMyDate = new MyDate(workingDate);

            // Calculate the difference in months
            const diffInMonths = workingDateMyDate.monthsDifference(
                accountOpeningMyDate.getDate(),
            );

            console.log('Difference in months:', diffInMonths);

            console.log('schemeLoanPercentage', schemeLoanPercentage);
            console.log('account created_at', accountOpeningDate);
            console.log(
                'afterLoanIsAvailable',
                CheckMonthForAvailabilityForLoan,
            );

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
            // Compare with the allowed loan period
            if (diffInMonths < CheckMonthForAvailabilityForLoan) {
                throw new ValidationException({
                    Amount: [
                        `Loan cannot be processed. Loan is not available until ${CheckMonthForAvailabilityForLoan} months from account opening.`,
                    ],
                });
            }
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
