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
    TRA_INTEREST_POSTING_IN_LOAN,
    TRA_PENAL_INTEREST_AMOUNT_DEBIT,
    TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
    TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_PENALTY_AMOUNT_RECEIVED,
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
import { LegalCase } from 'src/models/Legal/LegalCase';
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
        @InjectModel(LegalCase)
        private caseDetails: typeof LegalCase,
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
        // throw new Error('Legal Foreclosed');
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
                            attributes: ['id', 'AccountNumber'],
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
            const accJson = account.toJSON();
            accJson.CurrentDate =
                previousData.user.workingDate.toStringFormatDate();
            accJson.firstDateOfMonth = previousData.user.workingDate
                .firstDateOfMonth()
                .toStringFormatDate();
            accJson.lastDateOfMonth = previousData.user.workingDate
                .lastDateOfMonth()
                .toStringFormatDate();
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
            accJson.bike_surrendered_on = new MyDate(
                accJson.bike_surrendered_on,
            ).toStringFormatDate();
            accJson.legal_process_given_date = new MyDate(
                accJson.legal_process_given_date,
            ).toStringFormatDate();
            accJson.legal_filing_date = new MyDate(
                accJson.legal_filing_date,
            ).toStringFormatDate();
            accJson.totalEmiCount = await this.accountService.getPremiumsCount(
                accJson.id,
                transaction,
            );
            accJson.LoanAmountInWord = this.accountService.numberToWords(
                accJson.Amount,
            );
            accJson.memberSMAccountNumber =
                accJson.member.accounts[0].AccountNumber;

            // accJson.PaidEmiCount =
            //     await this.accountService.getPaidPremiumsCount(
            //         accJson,
            //         previousData.user.workingDate.toString(),
            //         transaction,
            //     );
            accJson.PaidEmiCount = await this.premiumModel.count({
                where: {
                    account_id: accJson.id,
                    PaidOn: { [Op.ne]: null },
                },
                transaction,
            });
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
            // accJson.dueEmiCount = await this.accountService.getDuePremiumsCount(
            //     accJson,
            //     previousData.user.workingDate.toString(),
            // );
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
            console.log(
                'accJson.lastPremiumDueDate',
                accJson.lastPremiumDueDate,
            );
            // throw new Error('vkvj');
            // Get only the date digit
            accJson.onlyPremiumDate = lastPremiumDate.getDateOfMonth();

            accJson.emi_amount = await this.accountService.getPremiumAmount(
                accJson.id,
                transaction,
            );
            accJson.monthly_interest_amount =
                accJson.emi_amount * accJson.totalEmiCount;
            // const legalProcessDate = new MyDate(
            //     accJson.legal_process_given_date,
            // )
            // .toStringFormatDate(true)
            // .toString();
            // console.log('legalProcessDate', legalProcessDate);
            // const penalty = accJson.extra_info?.penalty
            //     ? accJson.extra_info?.penalty
            //     : accJson.scheme_json.panelty;
            // const legalDate = new Date(account.legal_process_given_date);
            // legalDate.setDate(legalDate.getDate() - penalty); // Subtract 7 days
            // const fixedDate = new Date('2024-08-04');

            // // 2. Dono mein se jo badi (baad ki) date hai, use chunein
            // // Math.max() timestamps ko compare karega aur sabse bada wala dega
            // const comparisonDate = new Date(
            //     Math.max(legalDate.getTime(), fixedDate.getTime()),
            // );
            // accJson.totalEmiCountBeforeToday = await this.premiumModel.count({
            //     where: {
            //         account_id: accJson.id,
            //         // PaidOn: null,
            //         DueDate: {
            //             [Op.gt]: comparisonDate,
            //             [Op.lt]: previousData.user.workingDate.toString(),
            //         },
            //         // PaidOn null hai YA PaidOn DueDate se bada hai (baad mein paid hua)
            //         [Op.or]: [
            //             { PaidOn: null },
            //             {
            //                 PaidOn: {
            //                     [Op.gt]: Sequelize.col('DueDate'),
            //                 },
            //             },
            //         ],
            //     },

            //     // order: [['DueDate', 'ASC']],
            //     transaction,
            // });
            // throw new Error('vdfgdf');
            accJson.PenaltyCharged = await this.premiumModel.sum(
                'PaneltyCharged',
                {
                    where: {
                        account_id: account.id,
                        // DueDate: {
                        //     [Op.lte]: comparisonDate, // 'lte' ka matlab 'less than or equal'
                        // },
                    },
                    transaction,
                },
            );
            // accJson.afterGivenInLegalMonthCount = await this.premiumModel.count(
            //     {
            //         where: {
            //             account_id: account.id,
            //             PaneltyCharged: 0,
            //             // PaidOn: null,
            //             DueDate: {
            //                 [Op.gte]: comparisonDate,
            //                 [Op.lt]: previousData.user.workingDate.toString(),
            //             },
            //         },
            //     },
            // );

            // let accountPenalty = 0;
            // if (
            //     accJson.extra_info != null &&
            //     accJson.extra_info.penalty != null
            // ) {
            //     accountPenalty = accJson.extra_info.penalty;
            // } else {
            //     accountPenalty = accJson.scheme_json.panelty;
            // }
            // console.log(
            //     'accJson.extra_info?.penalty',
            //     accJson.extra_info?.penalty,
            // );
            // console.log(
            //     'accJson.scheme_json?.penalty',
            //     accJson.scheme_json?.penalty,
            // );
            // console.log('legalDate', legalDate);
            // console.log('fixedDate', fixedDate);
            // console.log('comparisonDate', comparisonDate);
            // console.log('penalty', accJson.scheme_json.panelty);
            // console.log(
            //     'totalEmiCountBeforeToday',
            //     accJson.totalEmiCountBeforeToday,
            // );
            // console.log('extra_info.penalty', accJson.extra_info.penalty);
            // console.log('accountPenalty', accountPenalty);

            // accJson.calculatePenaltyCharge = (
            //     (accJson.emi_amount * accountPenalty) /
            //     100
            // ).toFixed(); // Will be a valid number
            // console.log('accJson.emi_amount', accJson.emi_amount);
            // console.log(
            //     'calculatePenaltyCharge',
            //     accJson.calculatePenaltyCharge,
            // );
            // accJson.ManuallyChargeTotalPenalty =
            //     accJson.totalEmiCountBeforeToday *
            //     accJson.calculatePenaltyCharge;
            // console.log(
            //     'ManuallyChargeTotalPenalty',
            //     accJson.ManuallyChargeTotalPenalty,
            // );
            // console.log('accJson.PenaltyCharged', accJson.PenaltyCharged);
            // accJson.ManuallyChargeTotalPenalty =
            //     accJson.ManuallyChargeTotalPenalty + accJson.PenaltyCharged;
            // console.log(
            //     'ManuallyChargeTotalPenalty',
            //     accJson.ManuallyChargeTotalPenalty,
            // );
            // where: { account_id: accJson.id },
            // transaction,
            accJson.due_panelty = await this.accountService.getDuePenality(
                accJson.id,
                TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
                transaction,
            );
            accJson.other_charges = await this.accountService.getOtherCharges(
                accJson.id,
                transaction,
            );
            accJson.OtherReceived = await this.accountService.getOtherReceived(
                accJson,
                transaction,
                previousData.user.workingDate.toString(),
            );
            accJson.remaining_other_amount =
                accJson.other_charges - accJson.OtherReceived;
            // Step 1: get all memo ids where type != penalty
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

            // accJson.gst_amount_cr = await this.memoRowModel.sum('amountCr', {
            //     where: { account_id: accJson.id },
            //     transaction,
            // });
            // accJson.gst_amount_dr = await this.memoRowModel.sum('amountDr', {
            //     where: { account_id: accJson.id },
            //     transaction,
            // });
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
            // console.log('gst amount cr', accJson.gst_amount_cr);
            // console.log('gst amount Dr', accJson.gst_amount_dr);
            const memoMap = await this.getMemoTotals(
                accounts.map((a) => a.id),
                transaction,
            );
            const memo = memoMap[account.id];
            accJson.gst_amount_cr = memo.gstCr;
            accJson.gst_amount_dr = memo.gstDr;
            accJson.memorandumPenalty = memo.penDr;
            accJson.memorandumPenaltyReceived = memo.penCr;
            // console.log('gst amount cr', accJson.gst_amount_cr);
            accJson.gst_due = accJson.gst_amount_dr - accJson.gst_amount_cr;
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
            // accJson.AmountCreditedPenalty =
            //     (await this.rowModel.sum('amountCr', {
            //         where: {
            //             account_id: accJson.id,
            //             transaction_type_id:
            //                 await this.transactionService.getTransactionTypeId(
            //                     TRA_PENALTY_AMOUNT_RECEIVED,
            //                 ),
            //         },
            //         transaction,
            //     })) || 0;

            const premiums = await this.premiumModel.findAll({
                where: { account_id: accJson.id },
                transaction,
            });
            accJson.AmountCreditedEMI = premiums.reduce((sum, premium) => {
                return sum + premium.Amount * premium.Paid;
            }, 0);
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

            accJson.loan_panelty_per_day = accJson.dealer.loan_panelty_per_day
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
            console.log(
                'totalEmiCountBeforeToday',
                accJson.totalEmiCountBeforeToday,
            );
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
            // accJson.totalPenalty = accJson.PenaltyCharged;
            // accJson.totalPenalty = accJson.ManuallyChargeTotalPenalty;
            accJson.totalPenalty = accJson.AmountDebitedPenalty;
            // days * accJson.loan_panelty_per_day;
            // accJson.totalPenalty =
            //     // accJson.PenaltyCharged +
            //     accJson.ManuallyChargeTotalPenalty +
            //     accJson.uncounted_panelty_days * accJson.loan_panelty_per_day;

            // /* memorandum penalty record */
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
            accJson.memorandumPenaltyRemaining =
                accJson.memorandumPenalty - accJson.memorandumPenaltyReceived;

            console.log('accJson.totalPenalty', accJson.totalPenalty);
            accJson.remainingPenalty =
                accJson.totalPenalty - accJson.AmountCreditedPenalty;
            accJson.AmountCreditedTotal =
                accJson.AmountCreditedEMI +
                accJson.AmountCreditedPenalty +
                accJson.memorandumPenaltyReceived +
                accJson.OtherReceived +
                accJson.gst_amount_cr;

            accJson.AmountCreditedOther =
                accJson.AmountCreditedTotal -
                (accJson.AmountCreditedEMI + accJson.AmountCreditedPenalty);

            // accJson.total_overdue_amount =
            //     accJson.OverDuePremiumsAmount +
            //     accJson.due_panelty +
            //     accJson.other_charges;
            accJson.total_overdue_amount =
                accJson.OverDuePremiumsAmount +
                // accJson.due_panelty +
                accJson.remainingPenalty +
                accJson.memorandumPenaltyRemaining +
                accJson.gst_due +
                accJson.remaining_other_amount;
            console.log(
                'accJson.monthly_interest_amount',
                accJson.monthly_interest_amount,
            );
            console.log('accJson.totalPenalty', accJson.totalPenalty);
            console.log('accJson.remainingPenalty', accJson.remainingPenalty);
            console.log(
                'accJson.memorandumPenaltyRemaining',
                accJson.memorandumPenaltyRemaining,
            );
            console.log(
                'accJson.remaining_other_amount',
                accJson.remaining_other_amount,
            );
            console.log('accJson.other_charges', accJson.other_charges);
            console.log('accJson.gst_amount_dr', accJson.gst_amount_dr);
            console.log('accJson.preCloserDiscount', accJson.preCloserDiscount);
            // console.log(
            //     'accJson.time_over_interest',
            //     accJson.time_over_interest,
            // );
            // accJson.AmountDebitedTotal =
            //     accJson.monthly_interest_amount +
            //     accJson.ManuallyChargeTotalPenalty +
            //     // accJson.totalPenalty +
            //     accJson.other_charges +
            //     accJson.gst_amount_dr +
            //     accJson.preCloserDiscount +
            //     accJson.time_over_interest /* +
            //     accJson.forCloseCharge */;
            let interestSum = 0;
            const duePremiumsCount = accJson.dueEmiCount;
            const overduePremiumCount = accJson.overdue_premium_count;
            const premiumCount = duePremiumsCount - overduePremiumCount;
            const firstPremiumDate = new MyDate(accJson.first_premium_date);
            const lastPremiumsDate = new MyDate(accJson.lastPremiumDueDate);
            accJson.totalEmiTillDate = await this.premiumModel.count({
                where: {
                    account_id: account.id,
                    // PaidOn: null,
                    DueDate: {
                        [Op.lt]: previousData.user.workingDate.toString(),
                    },
                },
            });
            if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
                console.log('pre Closer');

                console.log('totalEmi till date', accJson.totalEmiTillDate);
                const effectiveToday =
                    today < lastPremiumsDate ? today : lastPremiumsDate;

                const interval = {
                    years:
                        effectiveToday.getFullYear() -
                        firstPremiumDate.getFullYear(),
                    months:
                        effectiveToday.getMonth() - firstPremiumDate.getMonth(),
                };
                const months = interval.months + interval.years * 12 + 1;

                const monthlyInterest = Math.round(
                    (((accJson.Amount * (accJson.scheme_json.Interest / 100)) /
                        12) *
                        (accJson.totalEmiCount + 1)) /
                        accJson.totalEmiCount,
                );
                console.log('monthlyInterest', monthlyInterest);

                interestSum = Math.round(
                    accJson.totalEmiTillDate * monthlyInterest,
                    // interestSum = Math.round(
                    //     accJson.totalEmiCount * ((monthlyInterest * 60) / 100.0),
                );
                console.log('flat intSum', interestSum);
            } else {
                interestSum = this.calculateLastNEMIsInterest(
                    accJson.Amount,
                    accJson.scheme_json.Interest,
                    accJson.totalEmiCount,
                    accJson.totalEmiTillDate,
                );
                console.log('Reducing intSum', interestSum);
            }
            // throw new Error('int sum');
            accJson.interestSum = interestSum.toFixed();
            accJson.AmountDebitedTotal = Math.round(
                accJson.Amount +
                    interestSum +
                    accJson.totalPenalty +
                    accJson.memorandumPenalty +
                    // accJson.totalPenalty +
                    accJson.other_charges +
                    accJson.gst_amount_dr +
                    Math.abs(accJson.preCloserDiscount) /* +
                    accJson.time_over_interest */,
                /* +
                accJson.forCloseCharge */
            );
            accJson.monthly_interest_amount = await this.rowModel.sum(
                'amountDr',
                {
                    where: { transaction_type_id: 28, account_id: accJson.id },
                    transaction,
                },
            );
            accJson.unPostedPenalty =
                accJson.uncounted_panelty_days * accJson.loan_panelty_per_day;

            accJson.AmountBalance =
                accJson.AmountDebitedTotal -
                accJson.AmountCreditedTotal.toFixed();
            /* ForClose Amount */

            /*Start this calculation field for old Loan  account and in this field calculation not effect for all accounts */
            const lastPremiumDueDate = new MyDate(
                accJson.lastPremiumDueDate,
            ).addMonths(1);
            // let interest = 0;
            // if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            //     interest = 18;
            // } else {
            //     interest = 0;
            //     if (parseFloat(accJson.scheme_json.Interest) < 18) {
            //         interest = parseFloat(accJson.scheme_json.Interest);
            //         console.log('IF time Over Interest', interest);
            //     } else {
            //         interest = parseFloat(accJson.scheme_json.Interest) + 2;
            //         console.log('else time Over Interest', interest);
            //         console.log('else time Over gst', account.gst_due);
            //     }
            // }

            const balanceCr =
                await this.accountService.getAccountBalanceAsOfDate(
                    account,
                    lastPremiumDueDate.toString(),
                    'Cr',
                );
            const balanceDr =
                await this.accountService.getAccountBalanceAsOfDate(
                    account,
                    lastPremiumDueDate.toString(),
                    'Dr',
                );
            accJson.amountCreditedTillTimeOver = balanceCr;
            accJson.balanceTillDateTimeOver =
                accJson.AmountDebitedTotal - accJson.amountCreditedTillTimeOver;
            /*End this calculation field for old Loan  account and in this field calculation not effect for all accounts */

            accJson.time_over_interest = await this.timeOverInterest(
                accJson,
                previousData.user.workingDate,
            );
            if (accJson.time_over_interest > 0) {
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
            console.log('Loan Amount', accJson.Amount);
            console.log('interestSum', interestSum);
            // console.log(
            //     'ManuallyChargeTotalPenalty',
            //     accJson.ManuallyChargeTotalPenalty,
            // );
            console.log('other_charges', accJson.other_charges);
            console.log('gst_amount_dr', accJson.gst_amount_dr);
            accJson.statementBalance =
                accJson.CurrentBalanceDr +
                accJson.OpeningBalanceDr -
                (accJson.CurrentBalanceCr + accJson.OpeningBalanceCr);
            accJson.statementBalance = accJson.statementBalance.toFixed(2);
            if (accJson.scheme_json.ReducingOrFlatRate === 'Flat') {
                console.log(
                    'flat accJson.forCloseCharge',
                    accJson.forCloseCharge,
                );
                accJson.forCloseAmount =
                    accJson.AmountDebitedTotal -
                    accJson.AmountCreditedTotal +
                    accJson.time_over_interest +
                    accJson.forCloseCharge;
                accJson.forCloseDoubleAmount = accJson.forCloseAmount * 2;

                accJson.forCloseAmountInWord =
                    this.accountService.numberToWords(accJson.forCloseAmount);
                accJson.forCloseDoubleAmountInWord =
                    this.accountService.numberToWords(
                        accJson.forCloseDoubleAmount,
                    );
                accJson.forCloseDoubleAmountForBikeSellInWord =
                    this.accountService.numberToWords(
                        accJson.forCloseDoubleAmountForBikeSell,
                    );
            } else {
                const forCloseAmountWithOutCharge = accJson.AmountBalance;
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
                    accJson.forCloseCharge = 0;
                } else {
                    console.log('esle vjsdlk', accJson.time_over_interest);
                    accJson.forCloseCharge =
                        Number(forCloseAmountWithOutCharge) * 0.05;
                }

                console.log(
                    'accJson.charge',
                    accJson.forCloseCharge,
                    typeof accJson.forCloseCharge,
                );
                console.log(
                    'accJson.time_over_interest',
                    accJson.time_over_interest,
                    typeof accJson.time_over_interest,
                );
                console.log(
                    'accJson.charge',
                    accJson.forCloseCharge,
                    typeof accJson.forCloseCharge,
                );
                const forClose =
                    forCloseAmountWithOutCharge +
                    accJson.time_over_interest +
                    Number(accJson.forCloseCharge);
                console.log('forClose', forClose, typeof forClose);

                accJson.forCloseCharge = accJson.forCloseCharge.toFixed(2);
                // accJson.charge = accJson.forCloseCharge.toFixed(2);
                accJson.forCloseAmount = Number(forClose);
                console.log(
                    'accJson.forCloseAmount',
                    forCloseAmountWithOutCharge + accJson.forCloseCharge,
                    typeof accJson.forCloseAmount,
                );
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
                accJson.memorandumPenalty +
                accJson.unPostedPenalty +
                accJson.other_charges +
                accJson.gst_amount_dr;
            console.log('accJson.Amount', accJson.Amount);
            console.log(
                'accJson.monthly_interest_amount',
                accJson.monthly_interest_amount,
            );
            console.log('accJson.totalPenalty', accJson.totalPenalty);
            console.log(accJson.unPostedPenalty);
            console.log(accJson.other_charges);
            console.log(accJson.gst_amount_dr);
            console.log(accJson.time_over_interest);
            console.log(accJson.forCloseCharge);
            console.log({
                AmountDebitedTotalForBIkeSell:
                    accJson.AmountDebitedTotalForBIkeSell,
                AmountCreditedTotal: accJson.AmountCreditedTotal,
                time_over_interest: accJson.time_over_interest,
                forCloseCharge: accJson.forCloseCharge,
                preCloserDiscount: accJson.preCloserDiscount,
            });
            accJson.forCloseAmountForBikeSell =
                Number(accJson.AmountDebitedTotalForBIkeSell) -
                Number(accJson.AmountCreditedTotal) +
                Number(accJson.time_over_interest) +
                Number(accJson.forCloseCharge) +
                Math.abs(Number(accJson.preCloserDiscount));
            accJson.forCloseAmountForBikeSell = Math.round(
                accJson.forCloseAmountForBikeSell,
            ).toFixed(3);
            accJson.forCloseDoubleAmountForBikeSell =
                accJson.forCloseAmountForBikeSell * 2;

            accJson.forCloseAmountBikeSellInWord =
                this.accountService.numberToWords(
                    accJson.forCloseAmountForBikeSell,
                );
            accJson.forCloseAmountForBikeSellRoundOff =
                Math.ceil(accJson.forCloseAmountForBikeSell / 1000) * 1000;
            // accJson.accountBalance =
            //     accJson.CurrentBalanceDr +
            //     accJson.OpeningBalanceDr -
            //     accJson.CurrentBalanceCr +
            //     accJson.OpeningBalanceCr;
            // console.log('accountBalance', accJson.accountBalance);
            accJson.forCloseAmountForSellNotice =
                Number(accJson.OverDuePremiumsAmount) +
                Number(accJson.remainingPenalty) +
                Number(accJson.memorandumPenaltyRemaining) +
                Number(accJson.remaining_other_amount) +
                Number(accJson.gst_due) +
                Number(accJson.time_over_interest);
            // accJson.forCloseAmountForSellNotice =
            //     Number(accJson.statementBalance) +
            //     Number(accJson.gst_due) +
            //     Number(accJson.time_over_interest);
            // const duePremiumsCount = accJson.dueEmiCount;
            // const overduePremiumCount = accJson.overdue_premium_count;
            // const premiumCount = duePremiumsCount - overduePremiumCount;
            // const interestSum = this.calculateLastNEMIsInterest(
            //     accJson.Amount,
            //     accJson.scheme_json.Interest,
            //     accJson.totalEmiCount,
            //     premiumCount,
            // );
            console.log(`interestSum: ${interestSum}`);
            console.log(`AccountNUmber: ${accJson.AccountNumber}`);
            console.log(
                `Sum of interest for the last ${premiumCount} EMIs: ${interestSum.toFixed(
                    2,
                )}`,
            );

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
            // console.log('accJson.legalInfo.amount', accJson.legalInfo.amount);
            if (accJson.legalInfo && accJson.legalInfo.amount !== null) {
                accJson.LegalInfoAmountInWord =
                    this.accountService.numberToWords(accJson.legalInfo.amount);
                accJson.LegalInfoDoubleAmountInWord =
                    this.accountService.numberToWords(
                        accJson.legalInfo.amount * 2,
                    );
                accJson.LegalInfoDoubleAmount = accJson.legalInfo.amount * 2;
            } else {
                accJson.LegalInfoAmountInWord = '';
                accJson.LegalInfoDoubleAmount = null;
                accJson.LegalInfoDoubleAmountInWord = null;
            }
            if (
                accJson.legalInfo &&
                accJson.legalInfo.legal_cheque_date !== null
            ) {
                accJson.legalInfoLegalChequeDate = new MyDate(
                    accJson.legalInfo.legal_cheque_date,
                ).toStringFormatDate(true);
            }
            if (
                accJson.legalInfo &&
                accJson.legalInfo.cheque_bounce_notice_delivered_date !== null
            ) {
                accJson.legalInfoLegalChequeBounceNoticeDeliveredDate =
                    new MyDate(
                        accJson.legalInfo.cheque_bounce_notice_delivered_date,
                    ).toStringFormatDate(true);
            }

            accJson.legalCaseDetails = await this.caseDetails.findOne({
                where: { account_id: accJson.id },
                transaction,
            });
            if (
                accJson.legalCaseDetails &&
                accJson.legalCaseDetails.name !== null
            ) {
                accJson.LegalCaseNo = accJson.legalCaseDetails.name;
            }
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
            accountsJson.push(accJson);
        }

        return accountsJson;
    }

    public async calculateForCloseCharge(
        account: any,
        today: MyDate,
    ): Promise<number> {
        const duePremiumsCount = account.dueEmiCount;
        const tillDateEmiCount = account.totalEmiTillDate;
        const totalEmiCount = account.totalEmiCount;
        const overduePremiumCount = account.overdue_premium_count;
        const premiumCount = duePremiumsCount - overduePremiumCount;
        const firstPremiumDate = new MyDate(account.first_premium_date);
        const lastPremiumDate = new MyDate(account.lastPremiumDueDate);

        const dateDiff = lastPremiumDate.daysDifference(today.getDate());
        const diffEmiCount = totalEmiCount - tillDateEmiCount;
        const effectiveToday = dateDiff > 0 ? lastPremiumDate : today;

        console.log('tillDateEmiCount  ', tillDateEmiCount);
        console.log('totalEmiCount  ', totalEmiCount);
        console.log('date Diff  ', dateDiff);
        console.log('overduePremiumCount  ', overduePremiumCount);
        console.log('firstPremiumDate ', firstPremiumDate.getDate());
        console.log('lastPremiumDate ', lastPremiumDate.getDate());
        console.log('today', today.getDate());
        console.log('effectiveToday ', effectiveToday.getDate());
        console.log('diffEmiCount ', diffEmiCount);

        const months =
            effectiveToday.monthsDifference(firstPremiumDate.getDate()) + 1;

        const monthlyInterest = Math.round(
            (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
                (account.totalEmiCount + 1)) /
                account.totalEmiCount,
        );

        let forCloseCharges = 0;
        console.log('account.totalEmiCount', account.totalEmiCount);
        console.log('months ', months);
        console.log('monthlyInterest ', monthlyInterest);
        console.log('forclose cal ', account.totalEmiCount - months);

        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            forCloseCharges = Math.round(
                diffEmiCount * ((monthlyInterest * 40) / 100.0),
            );
        }
        //  else {
        //     if (
        //         account.scheme_json.ReducingPreClosureInterestCal ===
        //         'Remaining Interest'
        //     ) {
        //         const interestSum = this.calculateLastNEMIsInterest(
        //             account.Amount,
        //             account.scheme_json.Interest,
        //             account.totalEmiCount,
        //             account.tillDateEmiCount,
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
            forCloseCharges = forCloseAmountWithOutCharge * 0.05;
            console.log(
                'forCloseAmountWithOutCharge',
                forCloseAmountWithOutCharge * 0.05,
            );
        }
        // }
        console.log('forCloseCharges', forCloseCharges, typeof forCloseCharges);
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

            const effectiveToday =
                today < lastPremiumDate ? today : lastPremiumDate;

            const interval = {
                years:
                    effectiveToday.getFullYear() -
                    firstPremiumDate.getFullYear(),
                months: effectiveToday.getMonth() - firstPremiumDate.getMonth(),
            };
            const months = interval.months + interval.years * 12 + 1;

            const monthlyInterest = Math.round(
                (((account.Amount * (account.scheme_json.Interest / 100)) /
                    12) *
                    (account.totalEmiCount + 1)) /
                    account.totalEmiCount,
            );

            // forCloseCharge = Math.round(
            //     (account.totalEmiCount - months) *
            //         ((monthlyInterest * 60) / 100.0),
            // );

            forCloseCharge = Math.round(
                account.dueEmiCount * ((monthlyInterest * 60) / 100.0),
            );
        } else {
            if (
                account.scheme_json.ReducingPreClosureInterestCal ===
                'Remaining Interest'
            ) {
                const interestSum = this.calculateLastNEMIsInterest(
                    account.Amount,
                    account.scheme_json.Interest,
                    account.totalEmiCount,
                    account.tillDateEmiCount,
                );
                console.log('interestSum', interestSum);
                forCloseCharge = Math.round((interestSum * 60) / 100.0);
                console.log('interestSum ForClose Chanrge', forCloseCharge);
            }
        }

        return -forCloseCharge;
    }
    // public async timeOverInterest(
    //     account: any,
    //     today: MyDate, // Assuming MyDate is a class representing dates
    // ): Promise<number> {
    //     let timeOverCharge = 0;
    //     const lastPremiumDate = new MyDate(
    //         account.lastPremiumDueDate,
    //     ).addMonths(1);
    //     const amount =
    //         account.CurrentBalanceDr +
    //         account.OpeningBalanceDr -
    //         (account.CurrentBalanceCr + account.OpeningBalanceCr);
    //     const balance = amount + account.gst_due;
    //     console.log('balance', balance);
    //     if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
    //         console.log('time over today', today);
    //         console.log('time over lastPremiumDate', lastPremiumDate);
    //         if (lastPremiumDate > today) {
    //             return 0;
    //         }

    //         // // Calculate days difference
    //         const daysDiff = today.daysDifference(lastPremiumDate.getDate());
    //         console.log('time over daysDiff', daysDiff);

    //         // // Calculate time over charge
    //         timeOverCharge = Math.round(
    //             ((balance * (18 / 100)) / 365) * daysDiff,
    //         );
    //     } else {
    //         let interest = 0;
    //         console.log('time Over balance', amount);
    //         // const reducingBalance = balance + account.gst_due;
    //         console.log('time Over reducingBalance', balance);
    //         if (parseFloat(account.scheme_json.Interest) < 18) {
    //             interest = parseFloat(account.scheme_json.Interest);
    //             console.log('IF time Over Interest', interest);
    //         } else {
    //             interest = parseFloat(account.scheme_json.Interest) + 2;
    //             console.log('else time Over Interest', interest);
    //             console.log('else time Over gst', account.gst_due);
    //         }
    //         const lastReducingPremiumDate = new MyDate(
    //             account.lastPremiumDueDate,
    //         );

    //         const daysDiff = today.daysDifference(
    //             lastReducingPremiumDate.getDate(),
    //         );
    //         // console.log('time over Reducing daysDiff', daysDiff);
    //         // Calculate 20% annual interest
    //         const annualInterestRate = interest; // For example, if you want 20% annual interest
    //         // const days = 108;

    //         // Convert the annual interest rate to a daily rate
    //         const dailyInterestRate = annualInterestRate / 365;
    //         // console.log('daily interest rate', dailyInterestRate);
    //         // Calculate the interest for the given number of days
    //         const totalInterestRate = (dailyInterestRate * daysDiff) / 100;
    //         // console.log('totalInterestRate', totalInterestRate);

    //         // Calculate the time over charge
    //         timeOverCharge = Math.round(balance * totalInterestRate);
    //         // console.log('time Over charges', timeOverCharge);
    //         if (lastReducingPremiumDate > today) {
    //             timeOverCharge = 0;
    //         }
    //     }

    //     return timeOverCharge ? timeOverCharge : 0;
    // }
    // public async timeOverInterest(
    //     account: any,
    //     today: MyDate, // Assuming MyDate is a class representing dates
    // ): Promise<number> {
    //     let timeOverCharge = 0;
    //     const lastPremiumDate = new MyDate(
    //         account.lastPremiumDueDate,
    //     ).addMonths(1);
    //     let interest = 0;
    //     if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
    //         interest = 18;
    //     } else {
    //         interest = 0;
    //         if (parseFloat(account.scheme_json.Interest) < 18) {
    //             interest = parseFloat(account.scheme_json.Interest);
    //             console.log('IF time Over Interest', interest);
    //         } else {
    //             interest = parseFloat(account.scheme_json.Interest) + 2;
    //             console.log('else time Over Interest', interest);
    //             console.log('else time Over gst', account.gst_due);
    //         }
    //     }

    //     const balanceCr = await this.accountService.getAccountBalanceAsOfDate(
    //         account,
    //         lastPremiumDate.toString(),
    //         'Cr',
    //     );
    //     const balanceDr = await this.accountService.getAccountBalanceAsOfDate(
    //         account,
    //         lastPremiumDate.toString(),
    //         'Dr',
    //     );

    //     const afterLastBalanceRows = await this.rowModel.findAll({
    //         where: {
    //             account_id: account.id,
    //             created_at: { [Op.gt]: lastPremiumDate.toString() },
    //         },
    //     });

    //     const lastOpeningBalance = balanceDr - balanceCr;
    //     const firstDateToCheckDiff = lastPremiumDate;
    //     console.log('lastOpeningBalance ', lastOpeningBalance);
    //     const balance = account.AmountBalance;
    //     const dateDiff = today.daysDifference(lastPremiumDate.getDate());
    //     console.log('interest ', interest);
    //     console.log('date diff ', dateDiff);
    //     console.log('balance ', balance);
    //     if (lastPremiumDate > today) {
    //         return 0;
    //     }
    //     timeOverCharge += Math.round(
    //         ((balance * (interest / 100)) / 365) * dateDiff,
    //     );
    //     // const lastOpeningBalance = balanceDr - balanceCr;
    //     // let firstDateToCheckDiff = lastPremiumDate;
    //     // console.log('lastOpeningBalance ', lastOpeningBalance);
    //     // let balance = lastOpeningBalance;
    //     // if (lastPremiumDate > today) {
    //     //     return 0;
    //     // }
    //     // console.log('balance ', balance);
    //     // console.log('interest', interest);
    //     // for (const tr of afterLastBalanceRows) {
    //     //     console.log('before', firstDateToCheckDiff);
    //     //     console.log('beforeBalance', balance);
    //     //     const trCreatedAt = new MyDate(tr.created_at);
    //     //     const dateDiff = trCreatedAt.daysDifference(
    //     //         firstDateToCheckDiff.getDate(),
    //     //     );
    //     //     console.log('dateDiff ', dateDiff);
    //     //     firstDateToCheckDiff = trCreatedAt;
    //     //     timeOverCharge += Math.round(
    //     //         ((balance * (interest / 100)) / 365) * dateDiff,
    //     //     );
    //     //     balance = balance + tr.amountDr - tr.amountCr;
    //     //     console.log('after date', firstDateToCheckDiff);
    //     //     console.log('after balance', balance);
    //     //     console.log('timeOverCharge Loop', timeOverCharge);
    //     // }

    //     // // console.log('lastOpeningBalance >>>', lastOpeningBalance);
    //     // // if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
    //     // console.log('time over today', today);
    //     // console.log('time over lastPremiumDate', lastPremiumDate);
    //     // if (lastPremiumDate > today) {
    //     //     return 0;
    //     // }

    //     // // // Calculate days difference
    //     // const daysDiff = today.daysDifference(firstDateToCheckDiff.getDate());
    //     // console.log('after Loop balance', balance);
    //     // console.log('after Loop firstDateToCheckDiff', firstDateToCheckDiff);
    //     // console.log('time over daysDiff', daysDiff);

    //     // // // Calculate time over charge
    //     // timeOverCharge += Math.round(
    //     //     ((balance * (interest / 100)) / 365) * daysDiff,
    //     // );
    //     // console.log('after Loop time over ', timeOverCharge);
    //     // // } else {
    //     // //     let interest = 0;
    //     // //     // console.log('time Over balance', amount);
    //     // //     // const reducingBalance = balance + account.gst_due;
    //     // //     // console.log('time Over reducingBalance', balance);
    //     // //     if (parseFloat(account.scheme_json.Interest) < 18) {
    //     // //         interest = parseFloat(account.scheme_json.Interest);
    //     // //         console.log('IF time Over Interest', interest);
    //     // //     } else {
    //     // //         interest = parseFloat(account.scheme_json.Interest) + 2;
    //     // //         console.log('else time Over Interest', interest);
    //     // //         console.log('else time Over gst', account.gst_due);
    //     // //     }
    //     // //     const lastReducingPremiumDate = new MyDate(
    //     // //         account.lastPremiumDueDate,
    //     // //     );
    //     // //     const daysDiff = today.daysDifference(
    //     // //         lastReducingPremiumDate.getDate(),
    //     // //     );
    //     // //     // console.log('time over Reducing daysDiff', daysDiff);
    //     // //     // Calculate 20% annual interest
    //     // //     const annualInterestRate = interest; // For example, if you want 20% annual interest
    //     // //     // const days = 108;
    //     // //     // Convert the annual interest rate to a daily rate
    //     // //     const dailyInterestRate = annualInterestRate / 365;
    //     // //     // console.log('daily interest rate', dailyInterestRate);
    //     // //     // Calculate the interest for the given number of days
    //     // //     // const totalInterestRate = (dailyInterestRate * daysDiff) / 100;
    //     // //     // console.log('totalInterestRate', totalInterestRate);
    //     // //     // Calculate the time over charge
    //     // //     // timeOverCharge = Math.round(balance * totalInterestRate);
    //     // //     // console.log('time Over charges', timeOverCharge);
    //     // //     if (lastReducingPremiumDate > today) {
    //     // //         timeOverCharge = 0;
    //     // //     }
    //     // // }
    //     console.log('time Over charges', timeOverCharge);
    //     return timeOverCharge ? timeOverCharge : 0;
    // }
    public async timeOverInterest(
        account: any,
        today: MyDate, // Assuming MyDate is a class representing dates
    ): Promise<number> {
        let timeOverCharge = 0;
        // const lastPremiumDate = new MyDate(
        //     account.lastPremiumDueDate,
        // ).addMonths(1);
        const lastPremiumDate = new MyDate(account.lastPremiumDueDate);
        let interest = 0;
        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            interest = 18;
        } else {
            interest = 0;
            if (parseFloat(account.scheme_json.Interest) < 18) {
                interest = parseFloat(account.scheme_json.Interest);
                console.log('IF time Over Interest', interest);
            } else {
                interest = parseFloat(account.scheme_json.Interest) + 2;
                console.log('else time Over Interest', interest);
                console.log('else time Over gst', account.gst_due);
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
        // const lastOpeningBalance = balanceDr - balanceCr;
        const lastOpeningBalance = account.AmountDebitedTotal - balanceCr;
        let firstDateToCheckDiff = lastPremiumDate;
        console.log('account.AmountBalance timve', account.AmountBalance);
        console.log('balanceCr timve', balanceCr);
        console.log('lastOpeningBalance ', lastOpeningBalance);
        let balance = lastOpeningBalance;
        if (lastPremiumDate > today) {
            return 0;
        }
        console.log('balance ', balance);
        console.log('interest', interest);
        // for (const tr of afterLastBalanceRows) {
        //     console.log('before', firstDateToCheckDiff);
        //     console.log('beforeBalance', balance);
        //     const trCreatedAt = new MyDate(tr.created_at);
        //     const dateDiff = trCreatedAt.daysDifference(
        //         firstDateToCheckDiff.getDate(),
        //     );
        //     console.log('dateDiff ', dateDiff);
        //     firstDateToCheckDiff = trCreatedAt;
        //     timeOverCharge += Math.round(
        //         ((balance * (interest / 100)) / 365) * dateDiff,
        //     );
        //     balance = balance + tr.amountDr - tr.amountCr;
        //     console.log('after date', firstDateToCheckDiff);
        //     console.log('after balance', balance);
        //     console.log('timeOverCharge Loop', timeOverCharge);
        // }
        for (const tr of afterLastBalanceRows) {
            console.log('before', firstDateToCheckDiff);
            console.log('beforeBalance', balance);

            const trCreatedAt = new MyDate(tr.created_at);
            // throw new Error('gsg');
            // Determine the end date for calculation - either today or tr.created_at, whichever is earlier
            const endDate = trCreatedAt <= today ? trCreatedAt : today;

            const dateDiff = endDate.daysDifference(
                firstDateToCheckDiff.getDate(),
            );

            console.log('dateDiff ', dateDiff);
            console.log('endDate used for calculation', endDate);
            console.log('interest', interest);

            firstDateToCheckDiff = endDate;

            timeOverCharge += Math.round(
                ((balance * (interest / 100)) / 365) * dateDiff,
            );

            balance = balance + tr.amountDr - tr.amountCr;

            console.log('after date', firstDateToCheckDiff);
            console.log('after balance', balance);
            console.log('timeOverCharge Loop', timeOverCharge);

            // If we've reached today, break the loop
            if (trCreatedAt > today) {
                break;
            }
        }

        // Handle the case where we need to calculate up to today after all transactions
        if (firstDateToCheckDiff < today) {
            const finalDateDiff = today.daysDifference(
                firstDateToCheckDiff.getDate(),
            );

            console.log(
                'Final calculation - dateDiff to today:',
                finalDateDiff,
            );
            console.log('Final balance for calculation:', balance);
            const temp = Math.round(
                ((balance * (interest / 100)) / 365) * finalDateDiff,
            );
            console.log('timeOverChargeeeeeeeeeeeeeee', timeOverCharge);
            timeOverCharge += Math.round(
                ((balance * (interest / 100)) / 365) * finalDateDiff,
            );

            console.log(
                'Final timeOverCharge after adding remaining days:',
                timeOverCharge,
            );
            console.log('temp:', temp);
        }

        console.log('time over today', today);
        console.log('time over lastPremiumDate', lastPremiumDate);
        if (lastPremiumDate > today) {
            return 0;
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

        /* ye temporary comment kiya hai  */
        // timeOverCharge += Math.round(
        //     ((balance * (interest / 100)) / 365) * daysDiff,
        // );
        console.log('after Loop time over ', timeOverCharge);
        // } else {
        //     let interest = 0;
        //     // console.log('time Over balance', amount);
        //     // const reducingBalance = balance + account.gst_due;
        //     // console.log('time Over reducingBalance', balance);
        //     if (parseFloat(account.scheme_json.Interest) < 18) {
        //         interest = parseFloat(account.scheme_json.Interest);
        //         console.log('IF time Over Interest', interest);
        //     } else {
        //         interest = parseFloat(account.scheme_json.Interest) + 2;
        //         console.log('else time Over Interest', interest);
        //         console.log('else time Over gst', account.gst_due);
        //     }
        //     const lastReducingPremiumDate = new MyDate(
        //         account.lastPremiumDueDate,
        //     );
        //     const daysDiff = today.daysDifference(
        //         lastReducingPremiumDate.getDate(),
        //     );
        //     // console.log('time over Reducing daysDiff', daysDiff);
        //     // Calculate 20% annual interest
        //     const annualInterestRate = interest; // For example, if you want 20% annual interest
        //     // const days = 108;
        //     // Convert the annual interest rate to a daily rate
        //     const dailyInterestRate = annualInterestRate / 365;
        //     // console.log('daily interest rate', dailyInterestRate);
        //     // Calculate the interest for the given number of days
        //     // const totalInterestRate = (dailyInterestRate * daysDiff) / 100;
        //     // console.log('totalInterestRate', totalInterestRate);
        //     // Calculate the time over charge
        //     // timeOverCharge = Math.round(balance * totalInterestRate);
        //     // console.log('time Over charges', timeOverCharge);
        //     if (lastReducingPremiumDate > today) {
        //         timeOverCharge = 0;
        //     }
        // }

        return timeOverCharge ? timeOverCharge : 0;
    }
    public calculateLastNEMIsInterest(
        principal,
        annualInterestRate,
        totalEMIs,
        lastNEMIs,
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
        console.log('last emi', lastNEMIs);
        // Calculate balance at the start of the period we're interested in
        for (let i = 1; i <= lastNEMIs; i++) {
            const interestForThisEMI = Number(remainingBalance * ratePerEMI);
            // console.log('ratePerEMI', ratePerEMI);
            totalInterest += interestForThisEMI;

            const principalForThisEMI = emi - interestForThisEMI;
            remainingBalance -= principalForThisEMI;
            console.log('interestForThisEMI', interestForThisEMI, i);
        }

        // Calculate interest for the last N EMIs
        // for (let i = totalEMIs - lastNEMIs + 1; i <= totalEMIs; i++) {
        //     const interestForThisEMI = remainingBalance * ratePerEMI;
        //     totalInterest += interestForThisEMI;
        //     const principalForThisEMI = emi - interestForThisEMI;
        //     console.log('principalForThisEMI', principalForThisEMI);
        //     remainingBalance -= principalForThisEMI;
        //     console.log('remainingBalanceee', remainingBalance);
        // }
        console.log('totalInterest', Math.round(totalInterest).toFixed());
        const int = Math.round((totalInterest * 40) / 100.0);
        console.log('int', int);
        return totalInterest;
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
