import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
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
export class CheckDealerLoanDepositTotalDepositAmountForLoanForCloseAccount extends BaseHook {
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
        previousData: BeforeActionExecuteParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<BeforeActionExecuteParams<LoanAccount>> {
        if (previousData.data.isDealerForClose) {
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
            // const memorandumPenaltyReceived = Number(
            //     forClose.memorandumPenaltyReceived,
            // );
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
            const dueEmiCount = Math.abs(forClose.dueEmiCount);
            const overDueEmiCount = Math.abs(forClose.overdue_premium_count);
            const actualEmiAmountCredit = Math.abs(
                forClose.actualEmiAmountCredit,
            );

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
            console.log('ForClose Settlement Amount:', settlementAmount);
            console.log('emiAmount:', emiAmount);
            console.log('overDueEmiCount:', overDueEmiCount);
            console.log('totalEmiCount:', totalEmiCount);
            console.log('crBalance:', crBalance);
            console.log('penaltyAmount:', penaltyAmount);
            console.log('emiExtraAmount:', emiExtraAmount);

            const totalPremium = totalEmiCount * emiAmount;
            const remainingEmi =
                loanAmount + totalMonthlyInterestAmount - actualEmiAmountCredit;

            let balance = Number(settlementAmount);

            // Initialize all amounts to 0
            previousData.data.Amount = 0;
            previousData.data.penalty = 0;
            previousData.data.remaining_other_amount = 0;
            previousData.data.time_over_interest = 0;
            previousData.data.gst_due = 0;
            previousData.data.forCloseCharge = 0;
            previousData.data.gstEntry = 0;
            // previousData.data.memorandumPenalty = memorandumPenalty;
            // previousData.data.memorandumPenaltyReceived =
            //     memorandumPenaltyReceived;
            // previousData.data.memorandumPenalty = memorandumPenaltyRemaining;
            console.log(
                '\n============ STEP 1: OVERDUE EMI ADJUSTMENT ============',
            );

            // Calculate overdue EMI amount
            const overdueEmiAmount =
                overDueEmiCount * emiAmount - emiExtraAmount;
            console.log('Overdue EMI Count:', overDueEmiCount);
            console.log('Overdue EMI Amount:', overdueEmiAmount);
            console.log('Available Balance:', balance);

            if (balance > 0 && overdueEmiAmount > 0) {
                if (balance >= overdueEmiAmount) {
                    previousData.data.Amount = overdueEmiAmount;
                    balance = balance - overdueEmiAmount;
                } else {
                    previousData.data.Amount = balance;
                    balance = 0;
                }
            }

            console.log('Overdue EMI Adjusted:', previousData.data.Amount);
            console.log('Balance After Overdue EMI:', balance);

            console.log(
                '\n============ STEP 2: PENALTY ADJUSTMENT ============',
            );

            if (balance > 0 && penaltyAmount > 0) {
                if (balance >= penaltyAmount) {
                    previousData.data.penalty = penaltyAmount;
                    balance = balance - penaltyAmount;
                } else {
                    previousData.data.penalty = balance;
                    balance = 0;
                }
            }

            console.log('Penalty Amount:', penaltyAmount);
            console.log('Penalty Applied:', previousData.data.penalty);
            console.log('Balance After Penalty:', balance);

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

            console.log(
                '\n============ STEP 3: REMAINING OTHER AMOUNT ADJUSTMENT ============',
            );

            if (balance > 0 && remainingOtherAmount > 0) {
                if (balance >= remainingOtherAmount) {
                    previousData.data.remaining_other_amount =
                        remainingOtherAmount;
                    balance = balance - remainingOtherAmount;
                } else {
                    previousData.data.remaining_other_amount = balance;
                    balance = 0;
                }
            }

            console.log('Remaining Other Amount:', remainingOtherAmount);
            console.log(
                'Remaining Other Amount Applied:',
                previousData.data.remaining_other_amount,
            );
            console.log('Balance After Remaining Other Amount:', balance);

            console.log(
                '\n============ STEP 4: GST DUE AMOUNT ADJUSTMENT ============',
            );

            if (balance > 0 && gstDueAmount > 0) {
                if (balance >= gstDueAmount) {
                    previousData.data.gst_due = gstDueAmount;
                    balance = balance - gstDueAmount;
                } else {
                    previousData.data.gst_due = balance;
                    balance = 0;
                }
            }

            console.log('GST Due Amount:', gstDueAmount);
            console.log('GST Due Applied:', previousData.data.gst_due);
            console.log('Balance After GST Due:', balance);

            console.log(
                '\n============ STEP 5: REMAINING EMI ADJUSTMENT ============',
            );

            // Calculate remaining EMI after overdue adjustment
            const totalRemainingEmi = remainingEmi - previousData.data.Amount;
            console.log('Remaining EMI :', remainingEmi);
            console.log(
                'Total Remaining EMI (after overdue):',
                totalRemainingEmi,
            );

            if (balance > 0 && totalRemainingEmi > 0) {
                if (balance >= totalRemainingEmi) {
                    previousData.data.Amount += totalRemainingEmi;
                    balance = balance - totalRemainingEmi;
                } else {
                    previousData.data.Amount += balance;
                    balance = 0;
                }
            }

            console.log(
                'Total EMI Amount (Overdue + Remaining):',
                previousData.data.Amount,
            );
            console.log('Final Balance:', balance);

            console.log('\n============ FINAL SUMMARY ============');
            console.log('Settlement Amount:', settlementAmount);
            console.log('EMI Amount:', previousData.data.Amount);
            console.log('Penalty:', previousData.data.penalty);
            console.log(
                'Remaining Other Amount:',
                previousData.data.remaining_other_amount,
            );
            console.log('GST Due:', previousData.data.gst_due);
            console.log('Unused Balance:', balance);

            previousData.data.balance = balance;

            // Calculate discount
            let discount = 0;
            discount = AccountBalance - settlementAmount;
            console.log('\nDiscount Calculation:');
            console.log('Account Balance:', AccountBalance);
            console.log('Settlement Amount:', settlementAmount);
            console.log('Discount:', discount);

            const checkDrBalance = previousData.modelInstance.CurrentBalanceDr;
            const checkCrBalance = previousData.modelInstance.CurrentBalanceCr;
            const Checkbalance = checkDrBalance - crBalance;

            console.log('\nAccount Balances:');
            console.log('DR Balance:', checkDrBalance);
            console.log('CR Balance:', checkCrBalance);
            console.log('Check Balance:', Checkbalance);
        }
        // throw new Error('dealer loan deposit');
        return previousData;
    }
}
