import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction, where } from 'sequelize';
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
import { of } from 'rxjs';

@Injectable()
export class MemberInterestCertificatedPrintList extends BaseHook {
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
        const id = previousData.fetchOptions['member_id'];
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        console.log('Member', id);
        console.log('From Date ', from_date);
        console.log('to_Date ', to_date);

        const member = await this.memberModel.findOne({
            where: { id: id },
            transaction,
        });

        const accounts = await this.accountModel.findAll({
            where: {
                member_id: id,
            },
            transaction,
        });

        throw new Error('MemberInterestCertificatePrintList');
        //     const AccountNumbers = (previousData.fetchOptions.where as any)
        //         .AccountNumbers;

        //     const accounts = await this.accountModel.findAll({
        //         // attributes: [
        //         //     'id',
        //         //     'AccountNumber',
        //         //     'member_id',
        //         //     'agent_id',
        //         //     'Amount',
        //         //     'branch_id',
        //         //     'staff_id',
        //         //     'created_at',
        //         // ],
        //         include: [
        //             {
        //                 model: Member,
        //                 as: 'member',
        //                 // attributes: [
        //                 //     'id',
        //                 //     'name',
        //                 //     'FatherOrHusbandName',
        //                 //     'CurrentAddress',
        //                 //     'PermanentAddress',
        //                 // ],
        //                 include: [
        //                     {
        //                         model: Account,
        //                         as: 'accounts',
        //                         attributes: ['id', 'AccountNumber'],
        //                         where: { account_type: 'SM', ActiveStatus: true },
        //                     },
        //                 ],
        //             },
        //             {
        //                 model: Staff,
        //                 as: 'staff',
        //                 attributes: ['id', 'name'],
        //             },
        //             {
        //                 model: Branch,
        //                 as: 'branch',
        //                 attributes: ['id', 'name'],
        //             },
        //             {
        //                 model: Agent,
        //                 as: 'agent',
        //                 attributes: ['id', 'code_no', 'AccountNumber'],
        //                 include: [
        //                     {
        //                         model: Member,
        //                         as: 'member',
        //                         attributes: [
        //                             'id',
        //                             'name',
        //                             'FatherOrHusbandName',
        //                             'PermanentAddress',
        //                             'CurrentAddress',
        //                             'PhoneNos',
        //                             'AdharNumber',
        //                             'PanNo',
        //                         ],
        //                     },
        //                 ],
        //             },
        //         ],
        //         where: {
        //             AccountNumber: { [Op.in]: AccountNumbers }, // Use the array of account numbers here
        //         },
        //     });

        //     const accountsJson = [];
        //     for (const account of accounts) {
        //         const accJson = account.toJSON();
        //         accJson.totalEmiCount = await this.accountService.getPremiumsCount(
        //             accJson.id,
        //             transaction,
        //         );
        //         accJson.LoanAmountInWord = this.accountService.numberToWords(
        //             accJson.Amount,
        //         );
        //         accJson.memberSMAccountNumber =
        //             accJson.member.accounts[0].AccountNumber;

        //         accJson.PaidEmiCount =
        //             await this.accountService.getPaidPremiumsCount(
        //                 accJson,
        //                 previousData.user.workingDate.toString(),
        //                 transaction,
        //             );
        //         accJson.dueEmiCount = await this.accountService.getDuePremiumsCount(
        //             accJson,
        //             previousData.user.workingDate.toString(),
        //         );
        //         accJson.overdue_premium_count =
        //             await this.accountService.getOverDuePremiumsCount(
        //                 accJson,
        //                 previousData.user.workingDate.toString(),
        //             );
        //         accJson.DuePremiumsAmount =
        //             await this.accountService.getDuePremiumsAmount(accJson);
        //         console.log('duePremiumsAmount:', accJson.duePremiumsAmount); // Debugging output
        //         accJson.OverDuePremiumsAmount =
        //             await this.accountService.getDuePremiumsAmount(
        //                 accJson,
        //                 previousData.user.workingDate.toString(),
        //             );
        //         accJson.dueDateDay = await this.accountService.getDueDateDay(
        //             accJson.id,
        //             transaction,
        //         );
        //         accJson.lastPremiumDueDate =
        //             await this.accountService.getLastPremiumDate(
        //                 accJson.id,
        //                 transaction,
        //             );
        //         accJson.emi_amount = await this.accountService.getPremiumAmount(
        //             accJson.id,
        //             transaction,
        //         );
        //         accJson.monthly_interest_amount =
        //             accJson.emi_amount * accJson.totalEmiCount;
        //         accJson.PenaltyCharged = await this.premiumModel.sum(
        //             'PaneltyCharged',
        //             {
        //                 where: {
        //                     account_id: account.id,
        //                 },
        //                 transaction,
        //             },
        //         );
        //         // where: { account_id: accJson.id },
        //         // transaction,
        //         accJson.due_panelty = await this.accountService.getDuePenality(
        //             accJson.id,
        //             TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
        //             transaction,
        //         );
        //         accJson.other_charges = await this.accountService.getOtherCharges(
        //             accJson.id,
        //             transaction,
        //         );
        //         accJson.OtherReceived = await this.accountService.getOtherReceived(
        //             accJson,
        //             transaction,
        //             previousData.user.workingDate.toString(),
        //         );
        //         accJson.remaining_other_amount =
        //             accJson.other_charges - accJson.OtherReceived;

        //         accJson.gst_amount_cr = await this.memoRowModel.sum('amountCr', {
        //             where: { account_id: accJson.id },
        //             transaction,
        //         });
        //         accJson.gst_amount_dr = await this.memoRowModel.sum('amountDr', {
        //             where: { account_id: accJson.id },
        //             transaction,
        //         });
        //         // console.log('gst amount cr', accJson.gst_amount_cr);
        //         accJson.gst_due = accJson.gst_amount_dr - accJson.gst_amount_cr;

        //         accJson.AmountCreditedPenalty =
        //             (await this.rowModel.sum('amountCr', {
        //                 where: {
        //                     account_id: accJson.id,
        //                     transaction_type_id:
        //                         await this.transactionService.getTransactionTypeId(
        //                             TRA_PENALTY_AMOUNT_RECEIVED,
        //                         ),
        //                 },
        //                 transaction,
        //             })) || 0;

        //         const premiums = await this.premiumModel.findAll({
        //             where: { account_id: accJson.id },
        //             transaction,
        //         });
        //         accJson.AmountCreditedEMI = premiums.reduce((sum, premium) => {
        //             return sum + premium.Amount * premium.Paid;
        //         }, 0);
        //         accJson.remaining_EMI_amount =
        //             accJson.monthly_interest_amount - accJson.AmountCreditedEMI;

        //         // Get the first premium date
        //         const firstPremium = await this.premiumModel.findOne({
        //             where: { account_id: accJson.id },
        //             order: [['DueDate', 'ASC']],
        //             transaction,
        //         });
        //         accJson.first_premium_date = firstPremium
        //             ? firstPremium.DueDate
        //             : null;

        //         // Get the last premium date
        //         // const lastPremium = await this.premiumModel.findOne({
        //         //     where: { account_id: accJson.id },
        //         //     order: [['DueDate', 'DESC']],
        //         //     transaction,
        //         // });
        //         // accJson.last_premium_date = lastPremium
        //         //     ? lastPremium.DueDate
        //         //     : null;
        //         // accJson.Paid = this.premiumModel.findOne({
        //         //     attributes: ['Paid'],
        //         //     where: { account_id: accJson.id },
        //         //     transaction,
        //         // });
        //         // accJson.AmountCreditedEMI = accJson.totalDueAmount =
        //         //     accJson.emi_amount *
        //         //     ;

        //         accJson.dealer = await this.dealerModel.findOne({
        //             attributes: ['id', 'name', 'loan_panelty_per_day'],
        //             where: { id: accJson.dealer_id },
        //             transaction,
        //         });
        //         // accJson.loan_panelty_per_day = accJson.dealer.loan_panelty_per_day;
        //         // accJson.branch_daily_dates = this.branchModel.findOne({
        //         //     attributes: ['id', 'name'],
        //         //     where: { id: accJson.dealer_id },
        //         //     transaction,
        //         // });
        //         // accJson.due_panelty + accJson.other_charges;
        //         accJson.forCloseCharge = await this.calculateForCloseCharge(
        //             accJson,
        //             previousData.user.workingDate,
        //         );
        //         accJson.preCloserDiscount = await this.calculatePreCloserDiscount(
        //             accJson,
        //             previousData.user.workingDate,
        //         );

        //         const closing = await this.closingModel.findOne({
        //             attributes: ['daily'],
        //             where: { branch_id: accJson.branch_id },
        //             transaction,
        //         });
        //         // console.log('closing', new MyDate(closing.daily));
        //         accJson.daily = new MyDate(closing.daily);
        //         console.log('daily', accJson.daily);
        //         const today = previousData.user.workingDate;

        //         accJson.uncounted_panelty_days =
        //             today.daysDifference(accJson.daily.getDate()) - 1;
        //         // console.log(
        //         //     'accJson.uncounted_panelty_days',
        //         //     accJson.uncounted_panelty_days,
        //         // );
        //         console.log(
        //             'accJson.accJson.PenaltyCharged',
        //             accJson.PenaltyCharged,
        //             typeof accJson.PenaltyCharged,
        //         );
        //         console.log(
        //             'accJson.accJson.uncounted_panelty_days',
        //             accJson.uncounted_panelty_days,
        //             typeof accJson.uncounted_panelty_days,
        //         );

        //         accJson.loan_panelty_per_day = parseFloat(
        //             accJson.dealer.loan_panelty_per_day,
        //         );
        //         console.log(
        //             'accJson.accJson.loan_panelty_per_day',
        //             accJson.loan_panelty_per_day,
        //             typeof accJson.loan_panelty_per_day,
        //         );
        //         accJson.totalPenalty =
        //             accJson.PenaltyCharged +
        //             accJson.uncounted_panelty_days * accJson.loan_panelty_per_day;
        //         console.log('accJson.totalPenalty', accJson.totalPenalty);
        //         accJson.remainingPenalty =
        //             accJson.totalPenalty - accJson.AmountCreditedPenalty;
        //         accJson.AmountCreditedTotal =
        //             accJson.AmountCreditedEMI +
        //             accJson.AmountCreditedPenalty +
        //             accJson.OtherReceived +
        //             accJson.gst_amount_cr;

        //         accJson.AmountCreditedOther =
        //             accJson.AmountCreditedTotal -
        //             (accJson.AmountCreditedEMI + accJson.AmountCreditedPenalty);

        //         // accJson.total_overdue_amount =
        //         //     accJson.OverDuePremiumsAmount +
        //         //     accJson.due_panelty +
        //         //     accJson.other_charges;
        //         accJson.time_over_interest = await this.timeOverInterest(
        //             accJson,
        //             previousData.user.workingDate,
        //         );
        //         accJson.AmountDebitedTotal =
        //             accJson.monthly_interest_amount +
        //             accJson.totalPenalty +
        //             accJson.other_charges +
        //             accJson.gst_amount_dr +
        //             accJson.preCloserDiscount +
        //             accJson.time_over_interest;
        //         /* ForClose Amount */
        //         if (accJson.scheme_json.ReducingOrFlatRate === 'Flat') {
        //             accJson.forCloseAmount =
        //                 accJson.AmountDebitedTotal - accJson.AmountCreditedTotal;
        //         } else {
        //             accJson.statementBalance =
        //                 accJson.CurrentBalanceDr +
        //                 accJson.OpeningBalanceDr -
        //                 (accJson.CurrentBalanceCr + accJson.OpeningBalanceCr);
        //             const forCloseAmountWithOutCharge =
        //                 accJson.statementBalance +
        //                 accJson.gst_due +
        //                 accJson.time_over_interest +
        //                 accJson.forCloseCharge;
        //             console.log(
        //                 'forCloseAmountWithOutCharge',
        //                 forCloseAmountWithOutCharge,
        //                 typeof forCloseAmountWithOutCharge,
        //             );
        //             accJson.charge = forCloseAmountWithOutCharge * 0.05;
        //             console.log(
        //                 'accJson.charge',
        //                 accJson.charge,
        //                 typeof accJson.charge,
        //             );
        //             accJson.forCloseAmount = (
        //                 forCloseAmountWithOutCharge + accJson.charge
        //             ).toFixed(2);
        //             accJson.statementBalance = accJson.statementBalance.toFixed(2);
        //             accJson.forCloseCharge = accJson.forCloseCharge.toFixed(2);
        //             accJson.charge = accJson.charge.toFixed(2);
        //         }

        //         if (accJson.extra_info.co_applicant) {
        //             accJson.coApplicant = await this.memberModel.findOne({
        //                 attributes: [
        //                     'id',
        //                     'name',
        //                     'FatherOrHusbandName',
        //                     'PermanentAddress',
        //                     'CurrentAddress',
        //                     'PhoneNos',
        //                     'AdharNumber',
        //                     'PanNo',
        //                 ],
        //                 where: { id: accJson.extra_info.co_applicant },
        //                 limit: 1,
        //                 transaction,
        //             });
        //         }
        //         const guarantor = await this.guarantorModel.findOne({
        //             where: { account_id: accJson.id },
        //             limit: 1,
        //             transaction,
        //         });
        //         if (guarantor) {
        //             accJson.guarantor = await this.memberModel.findOne({
        //                 where: { id: guarantor.member_id },
        //                 include: [
        //                     {
        //                         model: Account,
        //                         as: 'accounts',
        //                         attributes: ['id', 'AccountNumber'],
        //                         where: { account_type: 'SM', ActiveStatus: true },
        //                     },
        //                 ],
        //                 transaction,
        //             });
        //         }
        //         accJson.guarantorSMAccountNumber =
        //             accJson?.guarantor?.accounts[0].AccountNumber;

        //         accJson.legalInfo = await this.legalInfo.findOne({
        //             where: { account_id: accJson.id },
        //             transaction,
        //         });
        //         const allSubDoc = await this.submittedDocument.findAll({
        //             include: [
        //                 {
        //                     model: Document,
        //                     as: 'document',
        //                     attributes: ['id', 'name'],
        //                 },
        //             ],
        //             where: { accounts_id: accJson.id },
        //             transaction,
        //         });

        //         accJson.docNames = []; // Initialize accJson.docNames as an empty array

        //         for (const doc of allSubDoc) {
        //             const propertyName = doc.document.name.replace(/\s+/g, '_'); // Replace spaces with underscores
        //             accJson[propertyName] = doc.Description; // Dynamically create properties with modified names
        //             // accJson.docNames.push(propertyName); // Push modified document names into accJson.docNames array
        //         }
        //         accountsJson.push(accJson);
        //     }

        //     return accountsJson;
        // }

        // public async calculateForCloseCharge(
        //     account: any,
        //     today: MyDate,
        // ): Promise<number> {
        //     const firstPremiumDate = new MyDate(account.first_premium_date);
        //     const lastPremiumDate = new MyDate(account.lastPremiumDueDate);

        //     const dateDiff = lastPremiumDate.daysDifference(today.getDate());

        //     const effectiveToday = dateDiff > 0 ? lastPremiumDate : today;

        //     console.log('date Diff  ', dateDiff);
        //     console.log('firstPremiumDate ', firstPremiumDate);
        //     console.log('lastPremiumDate ', lastPremiumDate);
        //     console.log('today', today);
        //     console.log('effectiveToday ', effectiveToday);

        //     const months =
        //         firstPremiumDate.monthsDifference(effectiveToday.getDate()) + 1;
        //     console.log('months ', months);

        //     const monthlyInterest = Math.round(
        //         (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
        //             (account.totalEmiCount + 1)) /
        //             account.totalEmiCount,
        //     );

        //     let forCloseCharges = 0;

        //     if (account.scheme_json.ReducingOrFlatRate === 'flat') {
        //         forCloseCharges = Math.round(
        //             (account.totalEmiCount - months) *
        //                 ((monthlyInterest * 40) / 100.0),
        //         );
        //     } else {
        //         const interest = account.scheme_json.Interest / 1200;
        //         const months = account.totalEmiCount;
        //         const amount =
        //             (interest * -account.Amount * Math.pow(1 + interest, months)) /
        //             (1 - Math.pow(1 + interest, months));

        //         let bb = account.Amount;

        //         const previous_premiums = await this.premiumModel.findAll({
        //             where: {
        //                 account_id: account.id,
        //                 DueDate: {
        //                     [Op.lt]: today.lastDateOfMonth().addDays(1).toString(),
        //                 },
        //             },
        //         });

        //         let int_dd = 0;

        //         for (const p of previous_premiums) {
        //             console.log('int_dd ' + 1, int_dd);
        //             int_dd = bb * (account.scheme_json.Interest / 100 / 12);
        //             const pre_dd = amount - int_dd;
        //             const end_dd = bb - pre_dd;
        //             bb = bb - pre_dd;
        //         }

        //         forCloseCharges = Math.round(int_dd);
        //         console.log('previous_premiums.length', previous_premiums.length);
        //         console.log(
        //             'today.addDays(1).toString()',
        //             today.addDays(1).toString(),
        //         );
        //     }
        //     const existInterestEntry = await this.rowModel.findOne({
        //         where: {
        //             account_id: account.id,
        //             transaction_type_id:
        //                 await this.transactionService.getTransactionTypeId(
        //                     TRA_INTEREST_POSTING_IN_LOAN,
        //                 ),
        //             created_at: {
        //                 [Op.gte]: today.firstDateOfMonth().toString(),
        //                 [Op.lte]: today.addDays(1).toString(),
        //             },
        //         },
        //     });

        //     if (existInterestEntry) {
        //         console.log(
        //             'existInterestEntry',
        //             existInterestEntry.amountDr,
        //             typeof existInterestEntry.amountDr,
        //         );
        //         console.log('IN Exist');
        //         forCloseCharges = existInterestEntry.amountDr - forCloseCharges;
        //         console.log(
        //             'forCloseCharges',
        //             forCloseCharges,
        //             typeof forCloseCharges,
        //         );
        //         return forCloseCharges;
        //     }
        //     return forCloseCharges;
        // }
        // public async calculatePreCloserDiscount(
        //     account: any,
        //     today: MyDate,
        // ): Promise<number> {
        //     const firstPremiumDate = new MyDate(account.first_premium_date);
        //     const lastPremiumDate = new MyDate(account.lastPremiumDueDate);

        //     const effectiveToday =
        //         today < lastPremiumDate ? today : lastPremiumDate;

        //     const interval = {
        //         years:
        //             effectiveToday.getFullYear() - firstPremiumDate.getFullYear(),
        //         months: effectiveToday.getMonth() - firstPremiumDate.getMonth(),
        //     };
        //     const months = interval.months + interval.years * 12 + 1;

        //     const monthlyInterest = Math.round(
        //         (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
        //             (account.totalEmiCount + 1)) /
        //             account.totalEmiCount,
        //     );

        //     const forCloseCharge = Math.round(
        //         (account.totalEmiCount - months) * ((monthlyInterest * 60) / 100.0),
        //     );

        //     return forCloseCharge;
        // }
        // public async timeOverInterest(
        //     account: any,
        //     today: MyDate, // Assuming MyDate is a class representing dates
        // ): Promise<number> {
        //     const lastPremiumDate = new MyDate(
        //         account.lastPremiumDueDate,
        //     ).addMonths(1);
        //     console.log('time over today', today);
        //     console.log('time over lastPremiumDate', lastPremiumDate);
        //     if (lastPremiumDate > today) {
        //         return 0;
        //     }
        //     const accModel = await this.accountModel.findOne({
        //         where: { id: account.id },
        //     });
        //     const balanceDr = await this.accountService.getAccountBalanceAsOfDate(
        //         accModel,
        //         lastPremiumDate.toString(),
        //         'Dr',
        //     );
        //     const balanceCr = await this.accountService.getAccountBalanceAsOfDate(
        //         accModel,
        //         lastPremiumDate.toString(),
        //         'Cr',
        //     );
        //     console.log('balanceDr', balanceDr);
        //     console.log('balanceCr', balanceCr);

        //     const balance = balanceDr - balanceCr;
        //     console.log('balance', balance);

        //     // // Calculate days difference
        //     const daysDiff = today.daysDifference(lastPremiumDate.getDate());
        //     console.log('time over daysDiff', daysDiff);

        //     // // Calculate time over charge
        //     const timeOverCharge = Math.round(
        //         ((balance * (18 / 100)) / 365) * daysDiff,
        //     );

        //     return timeOverCharge;
    }
}
