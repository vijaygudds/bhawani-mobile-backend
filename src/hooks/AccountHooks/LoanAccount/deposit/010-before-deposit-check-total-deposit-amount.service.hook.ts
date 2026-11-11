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
        // if (!previousData.data.gstEntry && !previousData.data.TransferMode) {
        if (!previousData.data.gstEntry) {
            // throw error('check for deposit transfer');
            const totalDepositAmount = previousData.data.Amount;
            const loanAmount = Number(previousData.modelInstance.Amount);
            const actualEmiAmountCredit = await this.rowModel.sum('amountCr', {
                where: {
                    transaction_type_id: 18,
                    account_id: previousData.modelInstance.id,
                },
                transaction,
            });
            const NumberOfPremiums = previousData.modelInstance.scheme_json[
                'NumberOfPremiums'
            ] as number;
            if (
                previousData.modelInstance.scheme_json.ReducingOrFlatRate ===
                    'Flat' &&
                previousData.data.Amount
            ) {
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
            } else if (
                previousData.modelInstance.scheme_json.ReducingOrFlatRate ===
                    'Reducing' &&
                previousData.data.Amount
            ) {
                const totalPremiumInerestAmount =
                    this.calculateLastNEMIsInterest(
                        previousData.modelInstance.Amount,
                        previousData.modelInstance.scheme_json.Interest,
                        NumberOfPremiums,
                        NumberOfPremiums,
                    );
                const totalAllowedAmount =
                    loanAmount +
                    totalPremiumInerestAmount -
                    actualEmiAmountCredit;
                console.log(
                    'totalPremiumInerestAmount',
                    totalPremiumInerestAmount,
                );
                console.log('actual EMI Cr Balance', actualEmiAmountCredit);
                console.log(
                    'previousData.data.Amount',
                    previousData.data.Amount,
                );
                console.log('totalAllowedAmount', totalAllowedAmount);

                if (totalDepositAmount > totalAllowedAmount) {
                    throw new ValidationException({
                        Amount: [
                            "Can't deposit more than EMI Amount Reducing" +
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
            const memorandumPenalty = previousData.data.memorandumPenalty
                ? previousData.data.memorandumPenalty
                : 0;
            console.log('penaltyAmountCr', penaltyAmountCr);
            console.log('penaltyAmountDr', penaltyAmountDr);
            const remainingPenaltyAmount =
                memorandumPenalty + penaltyAmountDr - penaltyAmountCr;
            const depositPenalty = previousData.data.penalty;
            console.log('previousData.data.penalty', previousData.data.penalty);
            console.log(
                'memorandumPenalty',
                previousData.data.memorandumPenalty,
            );
            console.log('remainingPenaltyAmount', remainingPenaltyAmount);
            // throw new Error('checked');
            if (
                previousData.data.penalty > 0 &&
                depositPenalty > remainingPenaltyAmount
            ) {
                throw new ValidationException({
                    penalty: [
                        "Can't deposit more than Penalty Amount " +
                            remainingPenaltyAmount,
                    ],
                });
            }
        }
        // throw new Error('deposit check reducting interest');
        return previousData;
    }
    private calculateLastNEMIsInterest(
        principal,
        annualInterestRate,
        totalEMIs,
        lastNEMIs,
    ) {
        // Monthly interest rate
        const ratePerEMI = annualInterestRate / 12 / 100;

        // EMI calculation
        const emi =
            (principal * ratePerEMI * Math.pow(1 + ratePerEMI, totalEMIs)) /
            (Math.pow(1 + ratePerEMI, totalEMIs) - 1);

        let remainingBalance = principal;
        let totalInterest = 0;

        // ---------- Skip first EMIs (only reduce balance) ----------
        for (let i = 1; i <= totalEMIs - lastNEMIs; i++) {
            const interestForThisEMI = remainingBalance * ratePerEMI;
            const principalForThisEMI = emi - interestForThisEMI;
            remainingBalance -= principalForThisEMI;
        }

        // ---------- Calculate interest for last N EMIs ----------
        for (let i = totalEMIs - lastNEMIs + 1; i <= totalEMIs; i++) {
            const interestForThisEMI = remainingBalance * ratePerEMI;

            // Apply rounding rule here
            const roundedInterest = Math.max(0, Math.round(interestForThisEMI));

            totalInterest += roundedInterest;

            const principalForThisEMI = emi - interestForThisEMI;
            remainingBalance -= principalForThisEMI;

            console.log(
                'EMI',
                i,
                'Interest:',
                interestForThisEMI,
                'Rounded:',
                roundedInterest,
            );
        }

        console.log('Total Rounded Interest (Last N EMIs):', totalInterest);

        // 40% calculation (pre-closure logic)
        const fortyPercentInterest = Math.round((totalInterest * 40) / 100);

        console.log('40% Interest:', fortyPercentInterest);

        // Return what is actually useful
        return totalInterest;

        // return {
        //     totalInterest,
        //     fortyPercentInterest,
        // };
    }
}
