import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
    BeforeActionExecuteWithFilesParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TRA_INTEREST_POSTING_IN_RECURRING } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { HelperService } from '../../../../helper/helper.service';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class CheckTotalDepositAmountForLoanForCloseAccount extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteWithFilesParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<BeforeActionExecuteWithFilesParams<LoanAccount>> {
        if (typeof previousData.data.debit_account === 'string') {
            previousData.data.debit_account = JSON.parse(
                previousData.data.debit_account,
            );
        }
        if (typeof previousData.data.forCloseAccount === 'string') {
            previousData.data.forCloseAccount = JSON.parse(
                previousData.data.forCloseAccount,
            );
        }
        if (!previousData.user.branch_id) {
            previousData.user.branch_id =
                previousData.data.debit_account.branch_id;
        }
        // console.log(previousData.user);
        // console.log('previousData', previousData.files);
        // throw new Error('23213');
        // throw new Error('test');
        if (!previousData.data.isDealerForClose) {
            // throw new Error('recovery for close');
            // if (
            //     previousData.modelInstance.scheme_json.ReducingOrFlatRate ===
            //     'Reducing'
            // ) {
            //     throw new ValidationException({
            //         forCloseAmount: [
            //             `This Account Scheme is Reducing, Please Close this Account Manually`,
            //         ],
            //     });
            // }
            const currentCr = Number(
                previousData.modelInstance.CurrentBalanceCr ?? 0,
            );
            const currentDr = Number(
                previousData.modelInstance.CurrentBalanceDr ?? 0,
            );
            const openingCr = Number(
                previousData.modelInstance.OpeningBalanceCr ?? 0,
            );
            const openingDr = Number(
                previousData.modelInstance.OpeningBalanceDr ?? 0,
            );

            const AccountBalance: number =
                currentDr + openingDr - currentCr + openingCr;
            const amountCr = currentCr + openingCr;
            const amountDr = currentDr + openingDr;
            console.log('amountCr', amountCr);
            console.log('amountDr', amountDr);
            console.log('AccountBalance', AccountBalance);
            const settlementAmount = previousData.data.forecloseAmount;

            if (amountCr > amountDr) {
                throw new ValidationException({
                    forCloseAmount: [
                        `this Statement Amount is also Credited  ${AccountBalance} Please Close this Account Manually`,
                    ],
                });
            }
            // console.log(
            //     'previousData.transaction_reference_type',
            //     previousData.data.transaction_reference_type,
            // );
            // console.log(
            //     'previousData.transaction_reference',
            //     previousData.data.transaction_reference,
            // );
            // console.log('previousData.narration', previousData.data.narration);
            const forClose = previousData.data.forCloseAccount;

            previousData.data.difference =
                previousData.data.forecloseAmount - forClose.forCloseAmount;

            if (previousData.data.difference > 20) {
                throw new ValidationException({
                    forCloseAmount: [
                        `Can't deposit more than ₹20 above ForClose Amount (${forClose.forCloseAmount}).`,
                    ],
                });
            }
            // throw new Error('tes');
            // if (previousData.data.forecloseAmount > forClose.forCloseAmount) {
            //     throw new ValidationException({
            //         forCloseAmount: [
            //             "Can't deposit more than ForClose Amount " +
            //                 forClose.forCloseAmount,
            //         ],
            //     });
            // }

            const loanAmount = Number(forClose.Amount);
            const totalMonthlyInterestAmount = Number(
                forClose.monthly_interest_amount,
            );
            const forcloseCharge = Number(forClose.forCloseCharge);
            const emiAmount = Number(forClose.emi_amount);
            const totalEmiCount = Number(forClose.totalEmiCount);
            const crBalance = Number(forClose.actualEmiAmountCredit);
            const penaltyAmount = Number(forClose.remainingPenalty);
            // const memorandumPenalty = Number(forClose.memorandumPenalty);
            const memorandumPenalty = Number(
                forClose.memorandumPenaltyRemaining,
            );
            const remainingOtherAmount = Number(
                forClose.remaining_other_amount,
            );
            const timeOverAmount = Number(forClose.time_over_interest);
            const gstDueAmount = Number(forClose.gst_due);
            const emiExtraAmount = Number(forClose.extraEmiAmount);
            const preCloserDiscount = Math.abs(forClose.preCloserDiscount);
            const totalDueEmi = Math.abs(forClose.totalEmiTillDate);
            const oneMonthInterest = Math.abs(forClose.oneMonthInterest);
            const actualEmiAmountCredit = Math.abs(
                forClose.actualEmiAmountCredit,
            );

            const isDealerForClose = previousData.data.isDealerForClose;

            if (
                !previousData.data.forecloseAmount ||
                !previousData.data.debit_account ||
                previousData.data.debit_account.length === 0
            ) {
                throw new ValidationException({
                    forCloseAmount: [
                        'ForClose Amount AND Debit Account both are required',
                    ],
                });
            }

            // ---------------- CALCULATIONS ----------------
            // console.log(
            //     'forClose.remaining_other_amount:',
            //     forClose.remaining_other_amount,
            // );
            console.log(
                'previousData.data.Amount:',
                previousData.data.forecloseAmount,
            );
            console.log('emiAmount:', emiAmount);
            console.log('totalEmiCount:', totalEmiCount);
            console.log('crBalance:', crBalance);
            console.log('penaltyAmount:', penaltyAmount);
            console.log('emiExtraAmount:', emiExtraAmount);
            console.log('loanAmount:', loanAmount);
            console.log(
                'totalMonthlyInterestAmount:',
                totalMonthlyInterestAmount,
            );

            const totalPremium = totalEmiCount * emiAmount;
            const remainingEmi =
                loanAmount + totalMonthlyInterestAmount - actualEmiAmountCredit;

            let balance = Number(settlementAmount);

            console.log('ForClose Amount:', balance);
            console.log('totalPremium:', totalPremium);
            console.log('Remaining EMI:', remainingEmi);

            // ---------------- EMI ADJUSTMENT ----------------

            if (balance <= remainingEmi) {
                // Partial EMI payment
                previousData.data.Amount = balance;
                balance = 0;
            } else {
                // Full EMI close
                if (remainingEmi > 0) {
                    previousData.data.Amount = remainingEmi;
                    balance = balance - remainingEmi;
                }
            }
            if (previousData.data.Amount === undefined)
                previousData.data.Amount = 0;
            console.log('EMI Adjusted Amount:', previousData.data.Amount);
            console.log('Balance After EMI:', balance);

            // ---------------- PENALTY ADJUSTMENT ----------------

            previousData.data.penalty = 0;
            // previousData.data.memorandumPenaltyReceived =
            //     memorandumPenaltyReceived;
            // previousData.data.memorandumPenalty = memorandumPenaltyRemaining;
            // throw new Error('tset');

            if (balance > 0 && penaltyAmount > 0) {
                if (balance >= penaltyAmount) {
                    previousData.data.penalty = penaltyAmount;
                    balance = balance - penaltyAmount;
                } else {
                    previousData.data.penalty = balance;
                    balance = 0;
                }
            }

            console.log('penaltyAmount:', penaltyAmount);
            console.log('Penalty Applied:', previousData.data.penalty);
            console.log('Balance After Penalty:', balance);
            previousData.data.balance = balance;

            previousData.data.memorandumPenalty = 0;

            if (balance > 0 && memorandumPenalty > 0) {
                if (balance >= memorandumPenalty) {
                    previousData.data.memorandumPenalty = memorandumPenalty;
                    balance = balance - memorandumPenalty;
                } else {
                    previousData.data.memorandumPenalty = balance;
                    balance = 0;
                }
            }

            console.log('memorandumPenalty:', memorandumPenalty);
            console.log(
                'memorandumPenalty Applied:',
                previousData.data.memorandumPenalty,
            );
            console.log('Balance After memorandumPenalty:', balance);
            previousData.data.balance = balance;
            /* Execute Main Loan Account Deposit  action Hook call for Emi And Penalty Deposit Amount */
            // if (previousData.data.Amount) {
            //     await this.bhawaniQnatkControllerService.executeAction<UserDTO>(
            //         'LoanAccount',
            //         'deposit',
            //         previousData.data,
            //         previousData.user,
            //         false,
            //         transaction,
            //     );
            // }

            // ---------------- Remaining Other Amount ADJUSTMENT ----------------

            previousData.data.remaining_other_amount = 0;
            if (remainingOtherAmount < 0) {
                throw new ValidationException({
                    forCloseAmount: [
                        'Please Adust first Other Remaining Amount  Value is in Minus' +
                            remainingOtherAmount,
                    ],
                });
            }
            if (previousData.data.balance > 0 && remainingOtherAmount > 0) {
                if (previousData.data.balance >= remainingOtherAmount) {
                    previousData.data.remaining_other_amount =
                        remainingOtherAmount;
                    previousData.data.balance =
                        previousData.data.balance - remainingOtherAmount;
                } else {
                    previousData.data.remaining_other_amount =
                        previousData.data.balance;
                    previousData.data.balance = 0;
                }
            }

            console.log('remainingOtherAmount:', remainingOtherAmount);
            console.log(
                'remainingOtherAmount Applied:',
                previousData.data.remaining_other_amount,
            );

            console.log(
                'Balance After remaining other amount:',
                previousData.data.balance,
            );
            previousData.data.forCloseCharge = 0;

            if (previousData.data.balance > 0 && forcloseCharge > 0) {
                if (previousData.data.balance >= forcloseCharge) {
                    previousData.data.forCloseCharge = forcloseCharge;
                    previousData.data.balance =
                        previousData.data.balance - forcloseCharge;
                } else {
                    previousData.data.forCloseCharge =
                        previousData.data.balance;
                    previousData.data.balance = 0;
                }
            }

            console.log('forcloseCharge:', forcloseCharge);
            console.log(
                'previousData.data.forCloseCharge Applied:',
                previousData.data.forCloseCharge,
            );

            console.log(
                'Balance After forCloseCharge:',
                previousData.data.balance,
            );

            // ---------------- Time Over Amount ADJUSTMENT ----------------
            previousData.data.time_over_interest = 0;
            // if (!isDealerForClose) {
            if (previousData.data.balance > 0 && timeOverAmount > 0) {
                if (previousData.data.balance >= timeOverAmount) {
                    previousData.data.time_over_interest = timeOverAmount;
                    previousData.data.balance =
                        previousData.data.balance - timeOverAmount;
                } else {
                    previousData.data.time_over_interest =
                        previousData.data.balance;
                    previousData.data.balance = 0;
                }
            }
            // }

            console.log(
                'timeOverAmount:',
                previousData.data.time_over_interest,
            );
            console.log(
                'timeOverAmount Applied:',
                previousData.data.time_over_interest,
            );
            console.log('Balance After time over:', previousData.data.balance);

            // ---------------- GST Due Amount ADJUSTMENT ----------------
            previousData.data.gst_due = 0;

            if (previousData.data.balance > 0 && gstDueAmount > 0) {
                if (previousData.data.balance >= gstDueAmount) {
                    previousData.data.gst_due = gstDueAmount;
                    previousData.data.balance =
                        previousData.data.balance - gstDueAmount;
                } else {
                    previousData.data.gst_due = previousData.data.balance;
                    previousData.data.balance = 0;
                }
            }
            console.log('gstDueAmount:', gstDueAmount);
            console.log('gstDueAmount Applied:', previousData.data.gst_due);
            console.log(
                'Balance After Gst Due Amount:',
                previousData.data.balance,
            );
            // previousData.data.forCloseCharge = 0;

            // if (!isDealerForClose) {

            // }

            // console.log('Account Balance', AccountBalance);
            console.log(
                'previousData.data.forCloseCharge',
                previousData.data.forCloseCharge,
            );
            console.log('forcloseAccountAmount', settlementAmount);
            let discount = 0;
            discount = AccountBalance - settlementAmount;
            // if (AccountBalance > 0) {
            //     discount = AccountBalance;
            // }
            console.log('Balance', balance);
            console.log('Account Balance', AccountBalance);
            console.log('forcloseAccountAmount', settlementAmount);
            console.log('Discount', discount);
            previousData.data.gstEntry = 0;

            // console.log('Discount', discconst drBalance = previousData.modelInstance.CurrentBalanceDr;
            const checkDrBalance = previousData.modelInstance.CurrentBalanceDr;
            const checkCrBalance = previousData.modelInstance.CurrentBalanceCr;
            const Checkbalance = checkDrBalance - crBalance;
            console.log('after Emi Submit');
            console.log('drBalance  ', checkDrBalance);
            console.log('crBalance  ', checkCrBalance);
            console.log('balance  ', Checkbalance);
            // console.log('previousData.data.discount', previousData.data.discount);
            // ---------------- OPTIONAL (Future Use) ----------------
            // previousData.data.extraAmount = balance;
            // console.log('debit', previousData.modelInstance);
            // throw new Error('forclose');
        }
        return previousData;
    }
}
