import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { col, fn, QueryTypes, Transaction, where } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ILACExecute } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import Staff from 'src/models/Staff';
import Premium from 'src/models/Premium';
import { Op } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import {
    SPACE,
    TRA_INTEREST_POSTING_IN_LOAN,
    TRA_PENAL_INTEREST_AMOUNT_DEBIT,
    TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
    TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_PENALTY_AMOUNT_RECEIVED,
    TRA_PENALTY_AMOUNT_REVERT,
} from 'src/dto/constants';
import AccountGuarantors from 'src/models/AccountGuarantor';
import Document from 'src/models/Document';
import AccountDocuments from 'src/models/AccountDocuments';
import { LegalAccountInfo } from 'src/models/Legal/LegalAccountInfo';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { TransactionService } from 'src/transaction/transaction.service';
import { Dealer } from 'src/models/Dealer';
import Branch from 'src/models/Branch';
import { MyDate } from 'src/helper/my-date';
import Closing from 'src/models/Closing';
import { promises } from 'dns';
import Agent from 'src/models/Agent';
import { first, of } from 'rxjs';
import e from 'express';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { NUMBER } from 'sequelize';
import { HelperService } from 'src/helper/helper.service';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
// 👇 YAHAN paste karo (imports ke baad, class se pehle)
export interface MemoTotals {
    gstCr: number;
    gstDr: number;
    penDr: number;
    penCr: number;
}

interface MemoRowSum {
    account_id: number;
    memorandum_transaction_id: number;
    cr: string | null;
    dr: string | null;
}
@Injectable()
export class AccountForPrint extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Premium) private premiumModel: typeof Premium,
        @InjectModel(LegalAccountInfo)
        private legalInfo: typeof LegalAccountInfo,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Document) private documentAllModel: typeof Document,
        @InjectModel(AccountDocuments)
        private submittedDocument: typeof AccountDocuments,
        @InjectModel(AccountGuarantors)
        private guarantorModel: typeof AccountGuarantors,
        @InjectModel(MemorandumTransactionRow)
        private memoRowModel: typeof MemorandumTransactionRow,
        @InjectModel(MemorandumTransaction)
        private memoModel: typeof MemorandumTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Dealer)
        private dealerModel: typeof Dealer,
        @InjectModel(Branch)
        private branchModel: typeof Branch,
        @InjectModel(Closing)
        private closingModel: typeof Closing,
        private readonly helperService: HelperService,

        private accountService: AccountService,
        private transactionService: TransactionService,
    ) {
        super();
    }
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const AccountNumbers = (previousData.fetchOptions.where as any)
            .AccountNumbers;
        // throw new Error('Recovery Foreclosed');
        const accounts = await this.accountModel.findAll({
            // attributes: [
            //     'id',
            //     'AccountNumber',
            //     'member_id',
            //     'agent_id',
            //     'Amount',
            //     'branch_id',
            //     'staff_id',
            //     'created_at',
            // ],
            include: [
                {
                    model: Member,
                    as: 'member',
                    // attributes: [
                    //     'id',
                    //     'name',
                    //     'FatherOrHusbandName',
                    //     'CurrentAddress',
                    //     'PermanentAddress',
                    // ],
                    include: [
                        {
                            model: Account,
                            as: 'accounts',
                            attributes: [
                                'id',
                                'AccountNumber',
                                'Nominee',
                                'NomineeAge',
                                'RelationWithNominee',
                            ],
                            where: { account_type: 'SM' },
                        },
                    ],
                },
                {
                    model: Staff,
                    as: 'staff',
                    attributes: ['id', 'name'],
                },
                {
                    model: Branch,
                    as: 'branch',
                    attributes: ['id', 'name'],
                },
                {
                    model: Agent,
                    as: 'agent',
                    attributes: ['id', 'code_no', 'AccountNumber'],
                    include: [
                        {
                            model: Member,
                            as: 'member',
                            attributes: [
                                'id',
                                'name',
                                'FatherOrHusbandName',
                                'PermanentAddress',
                                'CurrentAddress',
                                'PhoneNos',
                                'AdharNumber',
                                'PanNo',
                            ],
                        },
                    ],
                },
            ],
            where: {
                AccountNumber: { [Op.in]: AccountNumbers }, // Use the array of account numbers here
            },
        });
        const accountsJson = [];
        for (const account of accounts) {
            console.log(
                'account.is_given_for_legal_process',
                account.is_given_for_legal_process,
            );
            // if (account.is_given_for_legal_process === true) {
            //     throw new ValidationException({
            //         Account: ['This Account is in Legal'],
            //     });
            // }
            const accJson = account.toJSON();

            accJson.CurrentDate =
                previousData.user.workingDate.toStringFormatDate();
            accJson.firstDateOfMonth = previousData.user.workingDate
                .firstDateOfMonth()
                .toStringFormatDate();
            accJson.lastDateOfMonth = previousData.user.workingDate
                .lastDateOfMonth()
                .toStringFormatDate();
            // accJson.CurrentBalanceOfAccountViaField =
            //     accJson.CurrentBalanceDr +
            //     accJson.OpeningBalanceDr -
            //     (accJson.CurrentBalanceCr + accJson.OpeningBalanceCr);
            const balanceCrAsOnDate =
                await this.accountService.getAccountBalanceAsOfDate(
                    account,
                    previousData.user.workingDate.toString(),
                    'Cr',
                );
            const balanceDrAsOnDate =
                await this.accountService.getAccountBalanceAsOfDate(
                    account,
                    previousData.user.workingDate.toString(),
                    'Dr',
                );

            const balance = balanceDrAsOnDate - balanceCrAsOnDate;
            accJson.CurrentBalanceOfAccount = Math.ceil(balance / 1000) * 1000;

            accJson.memberAddress =
                account.member?.CurrentAddress &&
                account.member?.CurrentAddress.trim() !== ''
                    ? account.member?.CurrentAddress
                    : account.member?.PermanentAddress;
            accJson.totalEmiCount = await this.accountService.getPremiumsCount(
                accJson.id,
                transaction,
            );
            accJson.LoanAmountInWord = this.accountService.numberToWords(
                accJson.Amount,
            );
            accJson.memberSMAccountNumber =
                accJson.member.accounts[0].AccountNumber;
            accJson.memberNominee = accJson.member.accounts[0].Nominee;
            accJson.memberNomineeAge = accJson.member.accounts[0].NomineeAge;
            accJson.memberNomineeRelation =
                accJson.member.accounts[0].RelationWithNominee;

            accJson.PaidEmiCount = await this.premiumModel.count({
                where: {
                    account_id: accJson.id,
                    PaidOn: { [Op.ne]: null },
                },
                transaction,
            });
            // accJson.PaidEmiCount =
            //     await this.accountService.getPaidPremiumsCount(
            //         accJson,
            //         previousData.user.workingDate.toString(),
            //         transaction,
            //     );
            // accJson.dueEmiCount = await this.accountService.getDuePremiumsCount(
            //     accJson,
            //     previousData.user.workingDate.toString(),
            // );
            accJson.dueEmiCount = await this.premiumModel.count({
                where: {
                    account_id: accJson.id,
                    // PaidOn: null,
                    PaneltyCharged: 0,
                    DueDate: {
                        [Op.gte]: previousData.user.workingDate.toString(),
                    },
                },
            });
            accJson.totalEmiTillDate = await this.premiumModel.count({
                where: {
                    account_id: account.id,
                    // PaidOn: null,
                    DueDate: {
                        [Op.lt]: previousData.user.workingDate.toString(),
                    },
                },
            });
            accJson.overdue_premium_count =
                await this.accountService.getOverDuePremiumsCount(
                    accJson,
                    previousData.user.workingDate.toString(),
                );
            accJson.DuePremiumsAmount =
                await this.accountService.getDuePremiumsAmount(accJson);
            console.log('duePremiumsAmount:', accJson.duePremiumsAmount); // Debugging output
            accJson.OverDuePremiumsAmount =
                await this.accountService.getDuePremiumsAmount(
                    accJson,
                    previousData.user.workingDate.toString(),
                );
            accJson.dueDateDay = await this.accountService.getDueDateDay(
                accJson.id,
                transaction,
            );
            accJson.lastPremiumDueDate =
                await this.accountService.getLastPremiumDate(
                    accJson.id,
                    transaction,
                );
            const lastPremiumDate = new MyDate(accJson.lastPremiumDueDate);

            // Get only the date digit
            accJson.onlyPremiumDate = lastPremiumDate.getDateOfMonth();

            accJson.emi_amount = await this.accountService.getPremiumAmount(
                accJson.id,
                transaction,
            );
            // accJson.monthly_interest_amount =
            //     accJson.emi_amount * accJson.totalEmiCount;
            const oneMonthInterest = await this.rowModel.findOne({
                attributes: ['amountDr'],
                where: { transaction_type_id: 28, account_id: accJson.id },
                transaction,
            });
            accJson.oneMonthInterest = oneMonthInterest?.amountDr;
            accJson.monthly_interest_amount = await this.rowModel.sum(
                'amountDr',
                {
                    where: { transaction_type_id: 28, account_id: accJson.id },
                    transaction,
                },
            );
            accJson.PenaltyCharged = await this.premiumModel.sum(
                'PaneltyCharged',
                {
                    where: {
                        account_id: account.id,
                    },
                    transaction,
                },
            );
            // where: { account_id: accJson.id },
            // transaction,
            accJson.due_panelty = await this.accountService.getDuePenality(
                accJson.id,
                TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
                transaction,
            );
            accJson.other_charges = await this.getOtherCharges(
                accJson.id,
                transaction,
            );
            accJson.OtherReceived = await this.getOtherReceived(
                accJson,
                transaction,
                previousData.user.workingDate.toString(),
            );
            // accJson.remaining_other_amount = Number(
            //     accJson.other_charges - accJson.OtherReceived,
            // ).toFixed(2);
            accJson.remaining_other_amount =
                accJson.other_charges - accJson.OtherReceived; // number
            accJson.remaining_other_amount = parseFloat(
                accJson.remaining_other_amount,
            ).toFixed(2);
            // // Step 1: get all memo ids where type != penalty
            // const gstMemoRecords = await this.memoModel.findAll({
            //     where: {
            //         memorandum_type: {
            //             [Op.notIn]: [
            //                 TRA_PENAL_INTEREST_AMOUNT_DEBIT,
            //                 TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
            //             ],
            //         },
            //     },
            //     attributes: ['id'],
            //     transaction,
            // });
            // const gstMemoIds = gstMemoRecords.map((m) => m.id);
            // // accJson.gst_amount_cr = await this.memoRowModel.sum('amountCr', {
            // //     where: { account_id: accJson.id },
            // //     transaction,
            // // });
            // // accJson.gst_amount_dr = await this.memoRowModel.sum('amountDr', {
            // //     where: { account_id: accJson.id },
            // //     transaction,
            // // });
            // // Step 2: sum only those rows for this account
            // accJson.gst_amount_cr = gstMemoIds.length
            //     ? await this.memoRowModel.sum('amountCr', {
            //           where: {
            //               account_id: accJson.id,
            //               memorandum_transaction_id: { [Op.in]: gstMemoIds }, // adjust FK column name if different
            //           },
            //           transaction,
            //       })
            //     : 0;

            // accJson.gst_amount_dr = gstMemoIds.length
            //     ? await this.memoRowModel.sum('amountDr', {
            //           where: {
            //               account_id: accJson.id,
            //               memorandum_transaction_id: { [Op.in]: gstMemoIds },
            //           },
            //           transaction,
            //       })
            //     : 0;
            console.log('gst amount cr', accJson.gst_amount_cr);
            console.log('gst amount Dr', accJson.gst_amount_dr);
            const memoMap = await this.getMemoTotals(
                accounts.map((a) => a.id),
                transaction,
            );
            const memo = memoMap[account.id];
            accJson.gst_amount_cr = memo.gstCr;
            accJson.gst_amount_dr = memo.gstDr;
            accJson.memorandumPenalty = memo.penDr;
            accJson.memorandumPenaltyReceived = memo.penCr;
            // // Step 1: find matching memo record(s) for this account + type
            // const memoRecords = await this.memoModel.findAll({
            //     where: {
            //         // account_id: accJson.id,
            //         memorandum_type: {
            //             [Op.in]: [
            //                 TRA_PENAL_INTEREST_AMOUNT_DEBIT,
            //                 TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
            //             ],
            //         },
            //     },
            //     attributes: ['id'],
            //     transaction,
            // });
            // const memoIds = memoRecords.map((m) => m.id);
            // // Step 2: sum rows linked to that memo
            // accJson.memorandumPenalty = memoIds.length
            //     ? await this.memoRowModel.sum('amountDr', {
            //           where: {
            //               memorandum_transaction_id: { [Op.in]: memoIds }, // adjust FK column name if different
            //               account_id: accJson.id,
            //           },
            //           transaction,
            //       })
            //     : 0;
            // accJson.memorandumPenaltyReceived = memoIds.length
            //     ? await this.memoRowModel.sum('amountCr', {
            //           where: {
            //               memorandum_transaction_id: { [Op.in]: memoIds }, // adjust FK column name if different
            //               account_id: accJson.id,
            //           },
            //           transaction,
            //       })
            //     : 0;
            // console.log('gstMemoIds', gstMemoIds);
            accJson.gst_due = accJson.gst_amount_dr - accJson.gst_amount_cr;
            // console.log('gst_cr', accJson.gst_amount_cr);
            // console.log('gst_dr', accJson.gst_amount_dr);
            // console.log('gst_due', accJson.gst_due);
            // console.log('memorandumPenalty', accJson.memorandumPenalty);
            // console.log(
            //     'accJson.memorandumPenaltyReceived',
            //     accJson.memorandumPenaltyReceived,
            // );
            // console.log('memoMap', memoMap);
            // console.log('PenDR', memo.penDr);
            // console.log('PenDR', memo.penDr);
            // console.log('PenCr', memo.gstDr);
            // console.log('PenDR', memo.gstCr);
            // throw new Error('gst');

            // throw new Error('fggjdl');

            accJson.AmountDebitedPenalty =
                (await this.rowModel.sum('amountDr', {
                    where: {
                        account_id: accJson.id,
                        transaction_type_id: 31,
                        // created_at: {
                        //     [Op.lte]: '2026-08-31 23:59:59',
                        // },
                    },
                    transaction,
                })) || 0;

            accJson.AmountCreditedPenalty =
                (await this.rowModel.sum('amountCr', {
                    where: {
                        account_id: accJson.id,
                        transaction_type_id: {
                            [Op.in]: [43, 52],
                            // [Op.in]: [
                            //     await this.transactionService.getTransactionTypeId(
                            //         TRA_PENALTY_AMOUNT_RECEIVED,
                            //         TRA_PENALTY_AMOUNT_REVERT,
                            //     ),
                            // ],
                        },
                        // created_at: {
                        //     [Op.lte]: '2026-08-31 23:59:59',
                        // },
                    },
                    transaction,
                })) || 0;
            console.log(
                'accJson.AmountCreditedPenalty',
                accJson.AmountCreditedPenalty,
            );
            console.log(
                'accJson.AmountDebitedPenalty',
                accJson.AmountDebitedPenalty,
            );
            // throw new Error('cxvxx');
            const premiums = await this.premiumModel.findAll({
                where: { account_id: accJson.id },
                transaction,
            });
            accJson.AmountCreditedEMI = premiums.reduce((sum, premium) => {
                return sum + premium.Amount * premium.Paid;
            }, 0);
            // accJson.AmountCreditedEMI =
            //     accJson.PaidEmiCount * accJson.oneMonthInterest +
            //     accJson.Amount;
            accJson.actualEmiAmountCredit = await this.rowModel.sum(
                'amountCr',
                {
                    where: {
                        transaction_type_id: { [Op.in]: [18, 99] },
                        account_id: accJson.id,
                    },
                    transaction,
                },
            );
            console.log(
                'accJson.actualEmiAmountCredit',
                typeof accJson.actualEmiAmountCredit,
            );
            console.log(
                'accJson.actualEmiAmountCredit',
                accJson.actualEmiAmountCredit,
            );
            accJson.extraEmiAmount =
                accJson.actualEmiAmountCredit - accJson.AmountCreditedEMI;
            accJson.remaining_EMI_amount =
                accJson.monthly_interest_amount - accJson.AmountCreditedEMI;

            // Get the first premium date
            const firstPremium = await this.premiumModel.findOne({
                where: { account_id: accJson.id },
                order: [['DueDate', 'ASC']],
                transaction,
            });
            accJson.first_premium_date = firstPremium
                ? firstPremium.DueDate
                : null;

            // Get the last premium date
            // const lastPremium = await this.premiumModel.findOne({
            //     where: { account_id: accJson.id },
            //     order: [['DueDate', 'DESC']],
            //     transaction,
            // });
            // accJson.last_premium_date = lastPremium
            //     ? lastPremium.DueDate
            //     : null;
            // accJson.Paid = this.premiumModel.findOne({
            //     attributes: ['Paid'],
            //     where: { account_id: accJson.id },
            //     transaction,
            // });
            // accJson.AmountCreditedEMI = accJson.totalDueAmount =
            //     accJson.emi_amount *
            //     ;

            accJson.dealer = await this.dealerModel.findOne({
                attributes: ['id', 'name', 'loan_panelty_per_day'],
                where: { id: accJson.dealer_id },
                transaction,
            });
            // accJson.loan_panelty_per_day = accJson.dealer.loan_panelty_per_day;
            // accJson.branch_daily_dates = this.branchModel.findOne({
            //     attributes: ['id', 'name'],
            //     where: { id: accJson.dealer_id },
            //     transaction,
            // });
            // accJson.due_panelty + accJson.other_charges;

            accJson.preCloserDiscount = await this.calculatePreCloserDiscount(
                accJson,
                previousData.user.workingDate,
            );

            const closing = await this.closingModel.findOne({
                attributes: ['daily'],
                where: { branch_id: accJson.branch_id },
                transaction,
            });
            // console.log('closing', new MyDate(closing.daily));
            accJson.daily = new MyDate(closing.daily);
            console.log('daily', accJson.daily);
            const today = previousData.user.workingDate;

            accJson.uncounted_panelty_days =
                today.daysDifference(accJson.daily.getDate()) - 1;
            // console.log(
            //     'accJson.uncounted_panelty_days',
            //     accJson.uncounted_panelty_days,
            // );
            console.log(
                'accJson.accJson.PenaltyCharged',
                accJson.PenaltyCharged,
                typeof accJson.PenaltyCharged,
            );
            console.log(
                'accJson.accJson.uncounted_panelty_days',
                accJson.uncounted_panelty_days,
                typeof accJson.uncounted_panelty_days,
            );

            accJson.loan_panelty_per_day = accJson.dealer?.loan_panelty_per_day
                ? parseFloat(accJson.dealer.loan_panelty_per_day)
                : 0;
            console.log(
                'accJson.accJson.loan_panelty_per_day',
                accJson.loan_panelty_per_day,
                typeof accJson.loan_panelty_per_day,
            );
            console.log(
                'accJson.PenaltyCharged',
                accJson.PenaltyCharged,
                typeof accJson.loan_panelty_per_day,
            );

            accJson.memorandumPenaltyRemaining =
                accJson.memorandumPenalty - accJson.memorandumPenaltyReceived;
            // accJson.totalPenalty = accJson.PenaltyCharged;
            accJson.totalPenalty = accJson.AmountDebitedPenalty;
            accJson.unPostedPenalty =
                accJson.uncounted_panelty_days * accJson.loan_panelty_per_day;
            // console.log('memoRecord', memoRecords);
            console.log('accJson.memorandumPenalty', accJson.memorandumPenalty);
            console.log('accJson.totalPenalty', accJson.totalPenalty);

            /* Calculate UnPosted Interest after account is in legal*/
            let unPostedInterest = 0;
            if (accJson.is_given_for_legal_process) {
                const lastInterestTransaction = await this.rowModel.findOne({
                    where: { transaction_type_id: 28, account_id: accJson.id },
                    order: [['id', 'DESC']],
                    transaction,
                });
                const unPostedInterestEMI = await this.premiumModel.findAll({
                    where: {
                        account_id: accJson.id,
                        DueDate: {
                            [Op.gt]: lastInterestTransaction.created_at,
                            [Op.lt]: previousData.user.workingDate.toString(),
                        },
                    },
                });
                const emiNumbers = unPostedInterestEMI
                    .map((p) => {
                        const monthsDiff =
                            (new MyDate(p.DueDate).getFullYear() -
                                new MyDate(accJson.created_at).getFullYear()) *
                                12 +
                            (new MyDate(p.DueDate).getMonth() -
                                new MyDate(accJson.created_at).getMonth());
                        return monthsDiff;
                    })
                    .sort((a, b) => a - b);

                const startEMI = emiNumbers[0];
                const endEMI = emiNumbers[emiNumbers.length - 1];
                unPostedInterest = this.calculateUnPostedInterest(
                    accJson.Amount,
                    accJson.scheme_json.Interest,
                    accJson.totalEmiCount,
                    startEMI,
                    endEMI,
                );
                // console.log('lastInterestTransaction', lastInterestTransaction);
                console.log('emiNumbers', emiNumbers);
                console.log('startEMI', startEMI);
                console.log('endEMI', endEMI);
                console.log('unPostedInterestEMI', unPostedInterestEMI.length);
                console.log('interestSum', unPostedInterest);
                // console.log(
                //     `Sum of interest for the last ${premiumCount} EMIs: ${unPostedInterest.toFixed(
                //         2,
                //     )}`,
                // );
            }
            accJson.unPostedInterest = Math.round(unPostedInterest);

            accJson.remainingPenalty =
                accJson.totalPenalty - accJson.AmountCreditedPenalty;
            accJson.AmountCreditedTotal =
                accJson.AmountCreditedEMI +
                accJson.AmountCreditedPenalty +
                accJson.OtherReceived +
                accJson.gst_amount_cr +
                accJson.memorandumPenaltyReceived +
                accJson.extraEmiAmount;

            accJson.AmountCreditedOther =
                accJson.AmountCreditedTotal -
                (accJson.AmountCreditedEMI + accJson.AmountCreditedPenalty);
            accJson.total_overdue_amount =
                accJson.OverDuePremiumsAmount +
                // accJson.due_panelty +
                accJson.remainingPenalty +
                accJson.memorandumPenaltyRemaining +
                accJson.gst_due +
                Number(accJson.remaining_other_amount) -
                Number(accJson.extraEmiAmount);
            console.log('OverDuePremiumsAmount', accJson.OverDuePremiumsAmount);
            console.log('remainingPenalty', accJson.remainingPenalty);
            console.log('gst_due', accJson.gst_due);
            console.log('total_overdue_amount', accJson.total_overdue_amount);
            // accJson.total_overdue_amount =
            //     accJson.OverDuePremiumsAmount +
            //     accJson.due_panelty +
            //     accJson.other_charges;
            accJson.combinedTotalPenalty =
                accJson.totalPenalty + accJson.memorandumPenalty;
            accJson.combinedReceivedPenalty =
                accJson.AmountCreditedPenalty +
                accJson.memorandumPenaltyReceived;
            accJson.combinedRemainingPenalty =
                accJson.memorandumPenaltyRemaining + accJson.remainingPenalty;
            accJson.time_over_interest = await this.timeOverInterest(
                accJson,
                previousData.user.workingDate,
            );
            if (
                accJson.time_over_interest > 0 ||
                accJson.account_type === 'Loan Against Deposit'
            ) {
                console.log(
                    'accJson.time_over_interest < 0',
                    accJson.time_over_interest,
                );
                accJson.forCloseCharge = 0;
            } else {
                console.log('esle vjsdlk', accJson.time_over_interest);
                accJson.forCloseCharge = await this.calculateForCloseCharge(
                    accJson,
                    previousData.user.workingDate,
                );
            }
            console.log('accjosn Amount', accJson.Amount);
            console.log(
                'accJson.monthly_interest_amount',
                accJson.monthly_interest_amount,
            );
            console.log('accJson.totalPenalty', accJson.totalPenalty);
            console.log('accJson.unPostedPenalty', accJson.totalPenalty);
            console.log('accJson.other_charges', accJson.other_charges);
            console.log('accJson.gst_amount_dr', accJson.gst_amount_dr);
            console.log('accJson.preCloserDiscount', accJson.preCloserDiscount);
            console.log(
                'accJson.time_over_interest',
                accJson.time_over_interest,
            );
            console.log('accJson.forCloseCharge', accJson.forCloseCharge);
            accJson.AmountDebitedTotal =
                accJson.Amount +
                accJson.monthly_interest_amount +
                accJson.totalPenalty +
                accJson.unPostedPenalty +
                accJson.other_charges +
                accJson.gst_amount_dr +
                accJson.memorandumPenalty +
                accJson.unPostedInterest +
                // accJson.preCloserDiscount +
                accJson.time_over_interest +
                accJson.forCloseCharge;
            // accJson.DealerLoanAmountDebitedTotal =
            //     accJson.Amount +
            //     accJson.monthly_interest_amount +
            //     accJson.totalPenalty +
            //     accJson.unPostedPenalty +
            //     accJson.other_charges +
            //     accJson.gst_amount_dr;
            accJson.DealerLoanAmountDebitedTotal =
                Number(accJson.OverDuePremiumsAmount) +
                Number(accJson.remainingPenalty) +
                Number(accJson.gst_due) +
                Number(accJson.memorandumPenaltyRemaining) +
                Number(accJson.unPostedInterest) +
                Number(accJson.remaining_other_amount);

            if (accJson.scheme_json.ReducingOrFlatRate === 'Flat') {
                accJson.forCloseAmount =
                    accJson.AmountDebitedTotal - accJson.AmountCreditedTotal;
                accJson.DealerLoanForCloseAmount =
                    accJson.DealerLoanAmountDebitedTotal -
                    accJson.extraEmiAmount /* -
                    accJson.AmountCreditedTotal */;
                accJson.forCloseDoubleAmount = accJson.forCloseAmount * 2;
            } else {
                accJson.statementBalance =
                    accJson.CurrentBalanceDr +
                    accJson.OpeningBalanceDr -
                    (accJson.CurrentBalanceCr + accJson.OpeningBalanceCr);
                const forCloseAmountWithOutCharge =
                    accJson.statementBalance +
                    accJson.gst_due +
                    accJson.memorandumPenaltyRemaining +
                    accJson.time_over_interest; /* +
                    accJson.forCloseCharge */
                accJson.forCloseDoubleAmountWithOutCharge =
                    forCloseAmountWithOutCharge;
                console.log(
                    'forCloseAmountWithOutCharge',
                    forCloseAmountWithOutCharge,
                    typeof forCloseAmountWithOutCharge,
                );
                if (accJson.time_over_interest > 0) {
                    console.log(
                        'accJson.time_over_interest < 0',
                        accJson.time_over_interest,
                    );
                    accJson.charge = 0;
                } else {
                    console.log('esle vjsdlk', accJson.time_over_interest);
                    accJson.charge = forCloseAmountWithOutCharge * 0.05;
                }
                console.log(
                    'accJson.charge',
                    accJson.charge,
                    typeof accJson.charge,
                );
                const forClose = (
                    forCloseAmountWithOutCharge + accJson.forCloseCharge
                ).toFixed(2);
                accJson.statementBalance = accJson.statementBalance.toFixed(2);
                accJson.forCloseCharge = accJson.forCloseCharge.toFixed(2);
                accJson.charge = accJson.charge.toFixed(2);
                accJson.forCloseAmount = forClose;
                accJson.forCloseDoubleAmount = accJson.forCloseAmount * 2;

                accJson.forCloseAmountInWord =
                    this.accountService.numberToWords(accJson.forCloseAmount);
                accJson.forCloseDoubleAmountInWord =
                    this.accountService.numberToWords(
                        accJson.forCloseDoubleAmount,
                    );
            }
            accJson.AmountDebitedTotalForBIkeSell =
                accJson.Amount +
                accJson.monthly_interest_amount +
                accJson.totalPenalty +
                accJson.unPostedPenalty +
                accJson.other_charges +
                accJson.memorandumPenalty +
                accJson.unPostedInterest +
                accJson.gst_amount_dr;
            accJson.forCloseAmountForBikeSell =
                Number(accJson.AmountDebitedTotalForBIkeSell) -
                Number(accJson.AmountCreditedTotal) +
                Number(accJson.time_over_interest) +
                Number(accJson.forCloseCharge) +
                Math.abs(Number(accJson.preCloserDiscount));
            accJson.forCloseDoubleAmountForBikeSell =
                accJson.forCloseAmountForBikeSell * 2;

            accJson.forCloseAmountBikeSellInWord =
                this.accountService.numberToWords(
                    accJson.forCloseAmountForBikeSell,
                );
            accJson.forCloseAmountForBikeSellRoundOff =
                Math.ceil(accJson.forCloseAmountForBikeSell / 1000) * 1000;
            accJson.forCloseAmountInWord = this.accountService.numberToWords(
                accJson.forCloseAmount,
            );
            accJson.forCloseDoubleAmountInWord =
                this.accountService.numberToWords(accJson.forCloseDoubleAmount);
            accJson.forCloseDoubleAmountForBikeSellInWord =
                this.accountService.numberToWords(
                    accJson.forCloseDoubleAmountForBikeSell,
                );
            const duePremiumsCount = accJson.dueEmiCount;
            const overduePremiumCount = accJson.overdue_premium_count;
            const premiumCount = duePremiumsCount - overduePremiumCount;

            // throw new Error('lastInterestTransaction');
            console.log(`AccountNUmber: ${accJson.AccountNumber}`);

            if (accJson.extra_info && accJson.extra_info.co_applicant) {
                accJson.coApplicant = await this.memberModel.findOne({
                    attributes: [
                        'id',
                        'name',
                        'FatherOrHusbandName',
                        'PermanentAddress',
                        'CurrentAddress',
                        'PhoneNos',
                        'AdharNumber',
                        'PanNo',
                    ],
                    where: { id: accJson.extra_info.co_applicant },
                    limit: 1,
                    transaction,
                });
            }
            const guarantor = await this.guarantorModel.findOne({
                where: { account_id: accJson.id },
                limit: 1,
                transaction,
            });
            if (guarantor) {
                accJson.guarantor = await this.memberModel.findOne({
                    where: { id: guarantor.member_id },
                    include: [
                        {
                            model: Account,
                            as: 'accounts',
                            attributes: ['id', 'AccountNumber'],
                            where: { account_type: 'SM', ActiveStatus: true },
                        },
                    ],
                    transaction,
                });
            }
            accJson.guarantorMemberAddress =
                accJson.guarantor?.CurrentAddress &&
                accJson.guarantor?.CurrentAddress.trim() !== ''
                    ? accJson.guarantor?.CurrentAddress
                    : accJson.guarantor?.PermanentAddress;
            accJson.guarantorSMAccountNumber =
                accJson?.guarantor?.accounts[0].AccountNumber;

            accJson.legalInfo = await this.legalInfo.findOne({
                where: { account_id: accJson.id },
                transaction,
            });
            accJson.guarantorSMAccountNumber =
                accJson?.guarantor?.accounts[0].AccountNumber;

            accJson.legalInfo = await this.legalInfo.findOne({
                where: { account_id: accJson.id },
                transaction,
            });
            const allSubDoc = await this.submittedDocument.findAll({
                include: [
                    {
                        model: Document,
                        as: 'document',
                        attributes: ['id', 'name'],
                    },
                ],
                where: { accounts_id: accJson.id },
                transaction,
            });

            accJson.docNames = []; // Initialize accJson.docNames as an empty array

            for (const doc of allSubDoc) {
                const propertyName = doc.document?.name.replace(/\s+/g, '_'); // Replace spaces with underscores
                accJson[propertyName] = doc?.Description; // Dynamically create properties with modified names
                // accJson.docNames.push(propertyName); // Push modified document names into accJson.docNames array
            }

            // const totalinterestSum = this.calculateLastNEMIsInterest(
            //     accJson.Amount,
            //     accJson.scheme_json.Interest,
            //     accJson.totalEmiCount,
            //     accJson.totalEmiCount,
            // );
            // accJson.DealerLoanAmountDebitedTotal =
            //     // accJson.Amount +
            //     // accJson.monthly_interest_amount +
            //     accJson.OverDuePremiumsAmount +
            //     accJson.remainingPenalty +
            //     // accJson.unPostedPenalty +
            //     accJson.remaining_other_amount +
            //     accJson.gst_due;

            console.log(
                'accJson.OverDuePremiumsAmount',
                accJson.OverDuePremiumsAmount,
            );
            console.log('accJson.remainingPenalty', accJson.remainingPenalty);
            console.log(
                'remaining_other_amount',
                accJson.remaining_other_amount,
            );
            console.log('accJson.gst_due', accJson.gst_due);
            console.log(
                'accJson.DealerLoanForCloseAmount',
                accJson.DealerLoanForCloseAmount,
            );
            console.log('extraEmiAmount', accJson.extraEmiAmount);
            console.log('last step');
            accJson.forCloseAmountForSellNotice =
                Number(accJson.OverDuePremiumsAmount) +
                Number(accJson.remainingPenalty) +
                Number(accJson.remaining_other_amount) +
                Number(accJson.gst_due) +
                Number(accJson.memo_remaining_penalty) +
                Number(accJson.time_over_interest);
            accountsJson.push(accJson);
        }

        return accountsJson;
    }
    public calculateUnPostedInterest(
        principal,
        annualInterestRate,
        totalEMIs,
        startEMI, // range start (1-based, inclusive)
        endEMI, // range end (inclusive)
    ) {
        // Convert annual interest rate to per-EMI rate
        const ratePerEMI = annualInterestRate / 12 / 100;
        console.log('annualInterestRate', annualInterestRate);
        // Calculate EMI amount
        const emi =
            (principal * ratePerEMI * Math.pow(1 + ratePerEMI, totalEMIs)) /
            (Math.pow(1 + ratePerEMI, totalEMIs) - 1);
        console.log('emi', emi);
        let remainingBalance = principal;
        let totalInterest = 0;
        console.log('tota emi', totalEMIs);
        // console.log('start emi', startEMI);
        // console.log('emd emi', startEMI);
        // Calculate balance at the start of the period we're interested in
        for (let i = 1; i <= endEMI; i++) {
            const interestForThisEMI = remainingBalance * ratePerEMI;
            const principalForThisEMI = emi - interestForThisEMI;
            console.log('interestForThisEMI before', interestForThisEMI, i);

            if (i >= startEMI && i <= endEMI) {
                totalInterest += interestForThisEMI;
                console.log('interestForThisEMI after', interestForThisEMI, i);
            }

            remainingBalance -= principalForThisEMI;
        }
        // for (let i = 1; i <= lastNEMIs; i++) {
        //     const interestForThisEMI = Number(remainingBalance * ratePerEMI);
        //     // console.log('ratePerEMI', ratePerEMI);
        //     totalInterest += interestForThisEMI;

        //     const principalForThisEMI = emi - interestForThisEMI;
        //     remainingBalance -= principalForThisEMI;
        // }
        console.log('totalInterest', Math.round(totalInterest).toFixed());
        const int = Math.round((totalInterest * 40) / 100.0);
        console.log('int', int);
        return totalInterest;
    }
    public async calculateForCloseCharge(
        account: any,
        today: MyDate,
    ): Promise<number> {
        const tillDateEmiCount = account.totalEmiTillDate;
        const duePremiumsCount = account.dueEmiCount;
        // const totalEmiCount = account.totalEmiCount;
        const overduePremiumCount = account.overdue_premium_count;
        const premiumCount = duePremiumsCount - overduePremiumCount;
        const firstPremiumDate = new MyDate(account.first_premium_date);
        const lastPremiumDate = new MyDate(account.lastPremiumDueDate);

        const dateDiff = lastPremiumDate.daysDifference(today.getDate());
        const diffEmiCount = account.totalEmiCount - tillDateEmiCount;
        const effectiveToday = dateDiff > 0 ? lastPremiumDate : today;

        console.log('date Diff  ', dateDiff);
        console.log('firstPremiumDate ', firstPremiumDate.getDate());
        console.log('lastPremiumDate ', lastPremiumDate.getDate());
        console.log('today', today.getDate());
        console.log('effectiveToday ', effectiveToday.getDate());

        const months =
            effectiveToday.monthsDifference(firstPremiumDate.getDate()) + 1;

        const monthlyInterest = Math.round(
            (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
                (account.totalEmiCount + 1)) /
                account.totalEmiCount,
        );
        // const monthlyInterest = Math.round(
        //     (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
        //         (account.totalEmiCount + 1)) /
        //         account.totalEmiCount,
        // );

        let forCloseCharges = 0;
        console.log('account.totalEmiCount', account.totalEmiCount);
        console.log('months ', months);
        console.log('monthlyInterest ', monthlyInterest);
        console.log('forclose cal ', account.totalEmiCount - months);

        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            forCloseCharges = Math.round(
                diffEmiCount * ((monthlyInterest * 40) / 100.0),
            );
            console.log('premiumCount ', premiumCount);
            console.log('monthlyInterest ', monthlyInterest);
            console.log('dueEMi ', duePremiumsCount);
            console.log('overduePremiumCount ', overduePremiumCount);
        }
        // else {
        //     if (
        //         account.scheme_json.ReducingPreClosureInterestCal ===
        //         'Remaining Interest'
        //     ) {
        //         const interestSum = this.calculateLastNEMIsInterest(
        //             account.Amount,
        //             account.scheme_json.Interest,
        //             account.totalEmiCount,
        //             account.dueEmiCount - account.overdue_premium_count,
        //             // account.dueEmiCount - account.overdue_premium_count,
        //         );
        //         console.log('interestSum', interestSum);
        //         forCloseCharges = Math.round((interestSum * 40) / 100.0);
        //         console.log('interestSum ForClose Chanrge', forCloseCharges);
        //     }
        else {
            const amount =
                account.CurrentBalanceDr +
                account.OpeningBalanceDr -
                (account.CurrentBalanceCr + account.OpeningBalanceCr);
            const forCloseAmountWithOutCharge = amount + account.gst_due;
            console.log('amount', amount);
            console.log('gst due', account.gst_due);
            console.log(
                'forCloseAmountWithOutCharge',
                forCloseAmountWithOutCharge,
            );
            // forCloseCharges = forCloseAmountWithOutCharge * 0.05;
            // console.log(
            //     'forCloseAmountWithOutCharge',
            //     forCloseAmountWithOutCharge * 0.05,
            const interestSum = this.calculateLastNEMIsInterest(
                account.Amount,
                account.scheme_json.Interest,
                account.totalEmiCount,
                account.dueEmiCount,
            );
            forCloseCharges = Math.round((interestSum * 40) / 100.0);
            console.log(
                'account.dueEmiCount - account.overdue_premium_count',
                account.dueEmiCount - account.overdue_premium_count,
            );
            console.log('forCloseCharges Interest SUM', interestSum);
            console.log(
                'forCloseCharges',
                forCloseCharges,
                typeof forCloseCharges,
            );
            // );
        }
        // }
        return forCloseCharges;
    }
    public async calculatePreCloserDiscount(
        account: any,
        today: MyDate,
    ): Promise<number> {
        let forCloseCharge = 0;
        const firstPremiumDate = new MyDate(account.first_premium_date);
        const lastPremiumDate = new MyDate(account.lastPremiumDueDate);
        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            console.log('pre Closer');
            console.log('firstPremiumDate', firstPremiumDate);
            console.log('lastPremiumDueDate', lastPremiumDate);

            const effectiveToday =
                today < lastPremiumDate ? today : lastPremiumDate;
            console.log('effectiveToday', effectiveToday);

            const interval = {
                years:
                    effectiveToday.getFullYear() -
                    firstPremiumDate.getFullYear(),
                months: effectiveToday.getMonth() - firstPremiumDate.getMonth(),
            };
            console.log('interval', interval);
            const months = interval.months + interval.years * 12 + 1;
            console.log('months', months);
            console.log('account.dueEmiCount', account.dueEmiCount);
            console.log('account.Amount', account.Amount);
            console.log(
                'account.scheme_json.Interest',
                account.scheme_json.Interest,
            );

            const monthlyInterest = Math.round(
                (((account.Amount * (account.scheme_json.Interest / 100)) /
                    12) *
                    (account.totalEmiCount + 1)) /
                    account.totalEmiCount,
            );
            console.log('monthlyInterest', monthlyInterest);

            forCloseCharge = Math.round(
                account.dueEmiCount * ((monthlyInterest * 60) / 100.0),
            );
            // forCloseCharge = Math.round(
            //     (account.dueEmiCount - months) *
            //         ((monthlyInterest * 60) / 100.0),
            // );
            console.log('preCloser ', forCloseCharge);
        } else {
            // if (
            //     account.scheme_json.ReducingPreClosureInterestCal ===
            //     'Remaining Interest'
            // ) {
            const interestSum = this.calculateLastNEMIsInterest(
                account.Amount,
                account.scheme_json.Interest,
                account.totalEmiCount,
                account.dueEmiCount,
            );
            const roundedInterest = Math.round(interestSum);
            console.log('Precloser reducing interest Sum  ', interestSum);
            // forCloseCharge = Math.round((interestSum * 60) / 100.0);
            forCloseCharge = forCloseCharge = Math.round(
                (roundedInterest * 60) / 100.0,
            );
            console.log('precloser  ForClose charge recuding', forCloseCharge);
            // }
        }

        return -forCloseCharge;
        // return -forCloseCharge;
    }
    public async timeOverInterest(
        account: any,
        today: MyDate, // Assuming MyDate is a class representing dates
    ): Promise<number> {
        let timeOverCharge = 0;
        const penaltyGrace = account.scheme_json.panelty_grace;
        const graceDays =
            penaltyGrace === null ||
            penaltyGrace === undefined ||
            penaltyGrace === ''
                ? 0
                : Number(penaltyGrace);

        const lastPremiumDate = new MyDate(account.lastPremiumDueDate).addDays(
            graceDays,
        );
        console.log(
            'lastPremiumDate without grace',
            new MyDate(account.lastPremiumDueDate),
        );
        console.log(
            'account.scheme_json.panelty_grace',
            account.scheme_json.panelty_grace,
        );
        console.log('lastPremiumDate with grace', lastPremiumDate);
        // const lastPremiumDate = new MyDate(
        //     account.lastPremiumDueDate,
        // ).addMonths(1);
        let interest = 0;
        if (account.account_type === 'Loan Against Deposit') {
            interest = parseFloat(account.scheme_json.Interest);
        } else if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            interest = 18;
        } else {
            if (parseFloat(account.scheme_json.Interest) < 18) {
                interest = parseFloat(account.scheme_json.Interest);
                console.log('IF time Over Interest', interest);
            } else {
                interest = parseFloat(account.scheme_json.Interest) + 2;
                console.log('Else time Over Interest', interest);
                console.log('Else time Over GST', account.gst_due);
            }
        }

        const balanceCr = await this.accountService.getAccountBalanceAsOfDate(
            account,
            lastPremiumDate.toString(),
            'Cr',
        );
        const balanceDr = await this.accountService.getAccountBalanceAsOfDate(
            account,
            lastPremiumDate.toString(),
            'Dr',
        );

        const afterLastBalanceRows = await this.rowModel.findAll({
            where: {
                account_id: account.id,
                created_at: { [Op.gt]: lastPremiumDate.toString() },
            },
        });
        const lastOpeningBalance = balanceDr - balanceCr;
        let firstDateToCheckDiff = lastPremiumDate;
        console.log('balanceDr ', balanceDr);
        console.log('balanceCr ', balanceCr);
        console.log('lastPremiumDate ', lastPremiumDate);
        console.log('lastOpeningBalance ', lastOpeningBalance);
        console.log('afterLastBalanceRows ', afterLastBalanceRows);
        let balance = lastOpeningBalance;
        if (lastPremiumDate > today) {
            return 0;
        }
        console.log('balance ', balance);
        console.log('interest', interest);
        for (const tr of afterLastBalanceRows) {
            console.log('before', firstDateToCheckDiff);
            console.log('beforeBalance', balance);
            const trCreatedAt = new MyDate(tr.created_at);
            const dateDiff = trCreatedAt.daysDifference(
                firstDateToCheckDiff.getDate(),
            );
            console.log('dateDiff ', dateDiff);
            firstDateToCheckDiff = trCreatedAt;
            timeOverCharge += Math.round(
                ((balance * (interest / 100)) / 365) * dateDiff,
            );
            balance = balance + tr.amountDr - tr.amountCr;
            console.log('after date', firstDateToCheckDiff);
            console.log('after balance', balance);
            console.log('timeOverCharge Loop', timeOverCharge);
        }

        // console.log('lastOpeningBalance >>>', lastOpeningBalance);
        // if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
        console.log('time over today', today);
        console.log('time over lastPremiumDate', lastPremiumDate);
        if (lastPremiumDate > today) {
            return 0;
        }

        // // Calculate days difference
        const daysDiff = today.daysDifference(firstDateToCheckDiff.getDate());
        console.log('after Loop balance', balance);
        console.log('after Loop firstDateToCheckDiff', firstDateToCheckDiff);
        console.log('time over daysDiff', daysDiff);

        // // Calculate time over charge
        timeOverCharge += Math.round(
            ((balance * (interest / 100)) / 365) * daysDiff,
        );
        console.log('after Loop time over ', timeOverCharge);

        return timeOverCharge ? timeOverCharge : 0;
    }
    public calculateLastNEMIsInterest(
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

    // public calculateLastNEMIsInterest(
    //     principal,
    //     annualInterestRate,
    //     totalEMIs,
    //     lastNEMIs,
    // ) {
    //     // Convert annual interest rate to per-EMI rate
    //     const ratePerEMI = annualInterestRate / 12 / 100;

    //     // Calculate EMI amount
    //     const emi =
    //         (principal * ratePerEMI * Math.pow(1 + ratePerEMI, totalEMIs)) /
    //         (Math.pow(1 + ratePerEMI, totalEMIs) - 1);

    //     let remainingBalance = principal;
    //     let totalInterest = 0;

    //     // Calculate balance at the start of the period we're interested in
    //     for (let i = 1; i <= totalEMIs - lastNEMIs; i++) {
    //         const interestForThisEMI = remainingBalance * ratePerEMI;
    //         const principalForThisEMI = emi - interestForThisEMI;
    //         remainingBalance -= principalForThisEMI;
    //         console.log('interestForThisEMI', interestForThisEMI, i);
    //     }

    //     // Calculate interest for the last N EMIs
    //     for (let i = totalEMIs - lastNEMIs + 1; i <= totalEMIs; i++) {
    //         const interestForThisEMI = remainingBalance * ratePerEMI;
    //         totalInterest += interestForThisEMI;
    //         const principalForThisEMI = emi - interestForThisEMI;
    //         remainingBalance -= principalForThisEMI;
    //     }
    //     console.log('totalInterest', totalInterest);
    //     const int = Math.round((totalInterest * 40) / 100.0);
    //     console.log('int', int);
    //     return totalInterest;
    // }

    public async getOtherCharges(
        accountId: number,
        transaction: Transaction,
        asOnDate?: string,
    ): Promise<number> {
        // const transactionTypeId =
        //     await this.transactionService.getTransactionTypeId(transactionType);
        // console.log('Transaction Type ID:', transactionTypeId);65,70,68,77,86,80,83,84,71,66,75,78,69,82,81,87,8,28,31
        const whereClause: any = {
            account_id: accountId,
            // transaction_type_id: { [Op.in]: [13, 39, 46] },
            transaction_type_id: {
                [Op.notIn]: [
                    65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81,
                    87, 8, 28, 31, 18, 96, 97, 99,
                ],
            },
        };

        // if (!asOnDate) {
        //     asOnDate = this.helperService.dateSystem().toString();
        // }
        if (asOnDate) {
            whereClause.created_at = {
                [Op.lt]: this.helperService
                    .dateSystem(asOnDate)
                    .addDays(1)
                    .toString(),
            };
        }
        console.log('asOnDate:', asOnDate);

        const amountDr: number = await this.rowModel.sum('amountDr', {
            where: whereClause,
            transaction,
        });

        console.log('Amount Dr:', amountDr);

        return amountDr || 0; // Return 0 if amountCr is null
    }
    public async getOtherReceived(
        account: Account,
        transaction: Transaction,
        asOnDate?: string,
    ): Promise<number> {
        // const transactionTypeId =
        //     await this.transactionService.getTransactionTypeId(transactionType);
        // console.log('Transaction Type ID:', transactionTypeId);
        const whereClause: any = {
            account_id: account.id,
            transaction_type_id: {
                [Op.notIn]: [
                    65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81,
                    87, 52, 18, 96, 97, 99,
                ],
            },
        };

        // if (!asOnDate) {
        //     asOnDate = this.helperService.dateSystem().toString();
        // }
        if (asOnDate) {
            whereClause.created_at = {
                [Op.lt]: this.helperService
                    .dateSystem(asOnDate)
                    .addDays(1)
                    .toString(),
            };
        }
        console.log('asOnDate:', asOnDate);

        const amountCr: number = await this.rowModel.sum('amountCr', {
            where: whereClause,
            transaction,
        });

        // const paidPremiumCount = await this.accountService.getPaidPremiumsCount(
        //     account,
        //     null,
        //     transaction,
        // );
        // const premiumAmount = await this.accountService.getPremiumAmount(
        //     account.id,
        //     transaction,
        // );
        console.log('Amount OtherReceived Cr:', amountCr);
        // console.log('paidPremiumCount :', paidPremiumCount);
        // console.log('premiumAmount :', premiumAmount);

        // const paidPremium = paidPremiumCount * premiumAmount;
        // console.log('paidPremium :', paidPremium);
        // const otherReceived = amountCr - paidPremium;
        // console.log('otherReceived :', otherReceived);
        // return amountCr || paidPremium || 0; // Return paidPremium if amountCr is null or 0
        // return Math.abs(otherReceived) || 0; // Return paidPremium if amountCr is null or 0
        return Math.abs(amountCr) || 0; // Return paidPremium if amountCr is null or 0
    }
    /**
     * Accounts ke GST aur memorandum-penalty totals, sabke liye sirf 2 queries me.
     * Return: { [accountId]: { gstCr, gstDr, penDr, penCr } }
     * Har requested accountId ka entry milega (memo na ho to sab 0).
     */
    public async getMemoTotals(
        accountIds: number[],
        transaction?: Transaction,
    ): Promise<Record<number, MemoTotals>> {
        const result: Record<number, MemoTotals> = {};
        for (const id of accountIds) {
            result[id] = { gstCr: 0, gstDr: 0, penDr: 0, penCr: 0 };
        }
        if (!accountIds.length) {
            return result;
        }

        // Query 1: sabhi accounts ki memo rows, account + memo ke hisaab se grouped
        const rows = (await this.memoRowModel.findAll({
            attributes: [
                'account_id',
                'memorandum_transaction_id',
                [fn('SUM', col('amountCr')), 'cr'],
                [fn('SUM', col('amountDr')), 'dr'],
            ],
            where: { account_id: { [Op.in]: accountIds } },
            group: ['account_id', 'memorandum_transaction_id'],
            raw: true,
            transaction,
        })) as unknown as MemoRowSum[];

        if (!rows.length) {
            return result;
        }

        // Query 2: sirf unhi memos ka type jo in rows me aaye (poori table nahi)
        const memoIds = Array.from(
            new Set(rows.map((r) => r.memorandum_transaction_id)),
        );
        const memos = (await this.memoModel.findAll({
            attributes: ['id', 'memorandum_type'],
            where: { id: { [Op.in]: memoIds } },
            raw: true,
            transaction,
        })) as unknown as { id: number; memorandum_type: string }[];

        const typeById = new Map<number, string>();
        for (const m of memos) {
            typeById.set(m.id, m.memorandum_type);
        }

        const penaltyTypes: unknown[] = [
            TRA_PENAL_INTEREST_AMOUNT_DEBIT,
            TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
        ];

        for (const r of rows) {
            const type = typeById.get(r.memorandum_transaction_id);
            if (type === undefined) {
                continue;
            }
            const t = result[r.account_id];
            const cr = Number(r.cr || 0);
            const dr = Number(r.dr || 0);
            if (penaltyTypes.includes(type)) {
                t.penDr += dr;
                t.penCr += cr;
            } else {
                t.gstCr += cr;
                t.gstDr += dr;
            }
        }

        return result;
    }
}
