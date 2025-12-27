import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import {
    TRA_INTEREST_POSTING_IN_LOAN,
    TRA_INTEREST_POSTING_IN_RECURRING,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { HelperService } from '../../../../helper/helper.service';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class CheckTotalDepositAmountForLoan extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            LoanAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountDepositDataDTO, UserDTO>
    > {
        console.log('file 1');
        if (!previousData.data.gstEntry) {
            if (
                previousData.modelInstance.scheme_json.ReducingOrFlatRate ===
                    'Flat' &&
                previousData.data.Amount
            ) {
                const loanAmount = Number(previousData.modelInstance.Amount);
                const actualEmiAmountCredit = await this.rowModel.sum(
                    'amountCr',
                    {
                        where: {
                            transaction_type_id: 18,
                            account_id: previousData.modelInstance.id,
                        },
                        transaction,
                    },
                );
                const oneMonthInterestData = await this.rowModel.findOne({
                    attributes: ['amountDr'],
                    where: {
                        transaction_type_id: 28,
                        account_id: previousData.modelInstance.id,
                    },
                    transaction,
                });
                const oneMonthInterest = oneMonthInterestData?.amountDr;
                const monthly_interest_amount = await this.rowModel.sum(
                    'amountDr',
                    {
                        where: {
                            transaction_type_id: 28,
                            account_id: previousData.modelInstance.id,
                        },
                        transaction,
                    },
                );
                const NumberOfPremiums = previousData.modelInstance.scheme_json[
                    'NumberOfPremiums'
                ] as number;

                const totalDepositAmount = previousData.data.Amount;
                const totalPremiumInerestAmount =
                    NumberOfPremiums * oneMonthInterest;
                const totalAllowedAmount =
                    loanAmount +
                    totalPremiumInerestAmount -
                    actualEmiAmountCredit;
                console.log(
                    'totalPremiumInerestAmount',
                    totalPremiumInerestAmount,
                );
                console.log('monthly Interst AMount', monthly_interest_amount);
                console.log('actual EMI Cr Balance', actualEmiAmountCredit);
                console.log(
                    'previousData.data.Amount',
                    previousData.data.Amount,
                );
                console.log('totalAllowedAmount', totalAllowedAmount);
                if (totalDepositAmount > totalAllowedAmount) {
                    throw new ValidationException({
                        Amount: [
                            "Can't deposit more than EMI Amount " +
                                totalAllowedAmount,
                        ],
                    });
                }
            }

            const penaltyAmountCr = await this.rowModel.sum('amountCr', {
                where: {
                    transaction_type_id: 52,
                    account_id: previousData.modelInstance.id,
                },
                transaction,
            });
            const penaltyAmountDr = await this.rowModel.sum('amountDr', {
                where: {
                    transaction_type_id: 31,
                    account_id: previousData.modelInstance.id,
                },
                transaction,
            });
            console.log('penaltyAmountCr', penaltyAmountCr);
            console.log('penaltyAmountDr', penaltyAmountDr);
            const remainingPenaltyAmount = penaltyAmountDr - penaltyAmountCr;
            const depositPenalty = previousData.data.penalty;
            if (depositPenalty > remainingPenaltyAmount) {
                throw new ValidationException({
                    penalty: [
                        "Can't deposit more than Penalty Amount " +
                            remainingPenaltyAmount,
                    ],
                });
            }
        }

        return previousData;
    }
}
