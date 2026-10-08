import { Injectable } from '@nestjs/common';
import { col, fn, Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import Premium from 'src/models/Premium';
import { AccountService } from 'src/account/account.service';
import {
    TRA_PENAL_INTEREST_AMOUNT_DEBIT,
    TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { Dealer } from 'src/models/Dealer';
import Closing from 'src/models/Closing';
import { MyDate } from 'src/helper/my-date';
import { HelperService } from 'src/helper/helper.service';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src';
import { UserDTO } from 'src/dto/user-token.dto';

const OTHER_CHARGE_EXCLUDED_TYPES = [
    65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81, 87, 8, 28, 31,
    18, 96, 97, 99,
];
const OTHER_RECEIVED_EXCLUDED_TYPES = [
    65, 70, 68, 77, 86, 80, 83, 84, 71, 66, 75, 78, 69, 82, 81, 87, 52, 18, 96,
    97, 99,
];
const TX_TYPES_NEEDED = [28, 31, 43, 52, 18, 99];

interface BikeSellRow {
    id: number;
    AccountNumber: string;
    forCloseAmountForBikeSellRoundOff: number;
}

interface MemoTotals {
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

// interface TxSumRow {
//     account_id: number;
//     transaction_type_id: number;
//     cr: string | null;
//     dr: string | null;
// }

// interface TxTotals {
//     monthlyInterest: number;
//     debitedPenalty: number;
//     creditedPenalty: number;
//     actualEmiCredit: number;
// }

// interface AmountRow {
//     account_id: number;
//     total: string | null;
// }

// interface CountRow {
//     account_id: number;
//     cnt: string | number;
// }

// interface PremiumStats {
//     dueEmiCount: number;
//     totalEmiTillDate: number;
//     amountCreditedEMI: number;
// }

interface BatchContext {
    today: MyDate;
    memo: Record<number, MemoTotals>;
    // tx: Record<number, TxTotals>;
    // otherCharges: Record<number, number>;
    // otherReceived: Record<number, number>;
    // premiums: Record<number, PremiumStats>;
    // dealerPenalty: Record<number, number>;
    // closingDaily: Record<number, any>;
}

@Injectable()
export class AccountRecoveryBikeSellForPrint extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Premium) private premiumModel: typeof Premium,
        @InjectModel(MemorandumTransactionRow)
        private memoRowModel: typeof MemorandumTransactionRow,
        @InjectModel(MemorandumTransaction)
        private memoModel: typeof MemorandumTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Dealer)
        private dealerModel: typeof Dealer,
        @InjectModel(Closing)
        private closingModel: typeof Closing,
        private readonly helperService: HelperService,
        private accountService: AccountService,
    ) {
        super();
    }

    // Endpoint entry point
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const whereClause = previousData.fetchOptions.where as any;
        console.log('whereClause', previousData.fetchOptions);
        const raw = whereClause.AccountNumbers;
        const accountNumbers: string[] = Array.isArray(raw) ? raw : [raw];
        return this.calculate(accountNumbers, previousData.user.workingDate);
    }

    async calculate(
        accountNumbers: string[],
        today: MyDate,
    ): Promise<BikeSellRow[]> {
        const accounts = await this.accountModel.findAll({
            attributes: [
                'id',
                'AccountNumber',
                'Amount',
                'scheme_json',
                'dealer_id',
                'branch_id',
                'account_type',
                'created_at',
                'is_given_for_legal_process',
                'CurrentBalanceCr',
                'CurrentBalanceDr',
            ],
            // where: { AccountNumber: { [Op.in]: ['udrfvl314', 'udrfvl317'] } },
            where: { AccountNumber: { [Op.in]: accountNumbers } },
        });
        // console.log('accounts', accountNumbers);
        // console.log('accounts', accounts.length);
        // throw new Error('recovery bike sell');
        if (!accounts.length) {
            return [];
        }

        const ids = accounts.map((a) => a.id);
        // const dealerIds = Array.from(
        //     new Set(accounts.map((a) => a.dealer_id).filter((d) => !!d)),
        // );
        // const branchIds = Array.from(
        //     new Set(accounts.map((a) => a.branch_id).filter((b) => !!b)),
        // );
        // const todayStr = today.toString();

        // Poore batch ke liye ek-ek baar (accounts ki ginti se independent)
        const ctx: BatchContext = {
            today,
            memo: await this.loadMemoTotals(ids),
            // tx: await this.loadTxTotals(ids),
            // otherCharges: await this.loadOtherCharges(ids),
            // otherReceived: await this.loadOtherReceived(ids, todayStr),
            // premiums: await this.loadPremiumStats(ids, todayStr),
            // dealerPenalty: await this.loadDealerPenalty(dealerIds),
            // closingDaily: await this.loadClosingDaily(branchIds),
        };

        return Promise.all(
            accounts.map((account) => this.processAccount(account, ctx)),
        );
    }

    // ---------------- per account ----------------
    private async processAccount(
        account: Account,
        ctx: BatchContext,
    ): Promise<BikeSellRow> {
        const accJson: any = account.toJSON();
        const id: number = accJson.id;
        // const today = ctx.today;
        // const todayStr = today.toString();

        const memo = ctx.memo[id];
        // const tx = ctx.tx[id];
        // const prem = ctx.premiums[id];

        // const [totalEmiCount, lastPremiumDueDate] = await Promise.all([
        //     this.accountService.getPremiumsCount(id, undefined),
        //     this.accountService.getLastPremiumDate(id, undefined),
        // ]);
        // accJson.totalEmiCount = totalEmiCount;
        // accJson.lastPremiumDueDate = lastPremiumDueDate;
        // accJson.dueEmiCount = prem.dueEmiCount;
        // accJson.totalEmiTillDate = prem.totalEmiTillDate;

        // // penalty per day (dealer) + unposted penalty (closing.daily)
        // const penaltyPerDay = ctx.dealerPenalty[accJson.dealer_id] || 0;
        // const daily = new MyDate(ctx.closingDaily[accJson.branch_id]);
        // const uncountedDays = today.daysDifference(daily.getDate()) - 1;
        // const unPostedPenalty = uncountedDays * penaltyPerDay;

        // const totalPenalty = tx.debitedPenalty;
        // const otherCharges = ctx.otherCharges[id] || 0;
        // const otherReceived = ctx.otherReceived[id] || 0;
        // const monthlyInterestAmount = tx.monthlyInterest;

        // const extraEmiAmount = tx.actualEmiCredit - prem.amountCreditedEMI;

        // // legal me gaye accounts ka unposted interest (sirf tab jab flag true ho)
        // const unPostedInterest = await this.getUnPostedInterest(
        //     accJson,
        //     todayStr,
        // );

        const amountCreditedTotal =
            Number(accJson.CurrentBalanceCr) + memo.gstCr + memo.penCr;

        const amountDebitedTotalForBikeSell =
            // accJson.Amount +
            // monthlyInterestAmount +
            Number(accJson.CurrentBalanceDr) + memo.penDr + memo.gstDr;

        // const preCloserDiscount = this.calculatePreCloserDiscount(accJson);
        // const timeOverInterest = await this.timeOverInterest(accJson, today);

        // let forCloseCharge = 0;
        // if (
        //     !(
        //         timeOverInterest > 0 ||
        //         accJson.account_type === 'Loan Against Deposit'
        //     )
        // ) {
        //     forCloseCharge = this.calculateForCloseCharge(accJson);
        // }
        console.log('AccountNumber', accJson.AccountNumber);
        console.log('accJson.CurrentBalanceDr', accJson.CurrentBalanceDr);
        console.log('accJson.CurrentBalanceCr', accJson.CurrentBalanceCr);
        console.log(
            'Balance',
            accJson.CurrentBalanceDr - accJson.CurrentBalanceCr,
        );
        console.log(
            'DebitTotal',
            Number(accJson.CurrentBalanceDr) + memo.penDr + memo.gstDr,
        );
        console.log(
            'CreditTotal',
            Number(accJson.CurrentBalanceCr) + memo.gstCr + memo.penCr,
        );
        console.log('accJson.Amount', accJson.Amount);
        // console.log('monthlyInterestAmount', monthlyInterestAmount);
        // console.log('totalPenalty', totalPenalty);
        // console.log('unPostedPenalty', unPostedPenalty);
        // console.log('otherCharges', otherCharges);
        console.log('memo.penCr', memo.penCr);
        console.log('memo.penDr', memo.penDr);
        // console.log('unPostedInterest', unPostedInterest);
        console.log('memo.gstDr', memo.gstDr);
        console.log('memo.gstCr', memo.gstCr);
        // console.log('timeOverInterest', timeOverInterest);
        // console.log('forCloseCharge', forCloseCharge);
        console.log('amountCreditedTotal', amountCreditedTotal);
        console.log(
            'amountDebitedTotalForBikeSell',
            amountDebitedTotalForBikeSell,
        );
        const forCloseAmountForBikeSell =
            Number(amountDebitedTotalForBikeSell) - Number(amountCreditedTotal);
        // +
        // Number(timeOverInterest) +
        // Number(forCloseCharge) +
        // Math.abs(Number(preCloserDiscount))
        return {
            id,
            AccountNumber: accJson.AccountNumber,
            forCloseAmountForBikeSellRoundOff:
                Math.ceil(forCloseAmountForBikeSell / 1000) * 1000,
        };
    }

    // ---------------- batch loaders ----------------
    private async loadMemoTotals(
        accountIds: number[],
    ): Promise<Record<number, MemoTotals>> {
        const result: Record<number, MemoTotals> = {};
        for (const id of accountIds) {
            result[id] = { gstCr: 0, gstDr: 0, penDr: 0, penCr: 0 };
        }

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
        })) as unknown as MemoRowSum[];
        if (!rows.length) {
            return result;
        }

        const memoIds = Array.from(
            new Set(rows.map((r) => r.memorandum_transaction_id)),
        );
        const memos = (await this.memoModel.findAll({
            attributes: ['id', 'memorandum_type'],
            where: { id: { [Op.in]: memoIds } },
            raw: true,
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

    // private async loadTxTotals(
    //     accountIds: number[],
    // ): Promise<Record<number, TxTotals>> {
    //     const result: Record<number, TxTotals> = {};
    //     for (const id of accountIds) {
    //         result[id] = {
    //             monthlyInterest: 0,
    //             debitedPenalty: 0,
    //             creditedPenalty: 0,
    //             actualEmiCredit: 0,
    //         };
    //     }
    //     const rows = (await this.rowModel.findAll({
    //         attributes: [
    //             'account_id',
    //             'transaction_type_id',
    //             [fn('SUM', col('amountCr')), 'cr'],
    //             [fn('SUM', col('amountDr')), 'dr'],
    //         ],
    //         where: {
    //             account_id: { [Op.in]: accountIds },
    //             transaction_type_id: { [Op.in]: TX_TYPES_NEEDED },
    //         },
    //         group: ['account_id', 'transaction_type_id'],
    //         raw: true,
    //     })) as unknown as TxSumRow[];

    //     for (const r of rows) {
    //         const t = result[r.account_id];
    //         const cr = Number(r.cr || 0);
    //         const dr = Number(r.dr || 0);
    //         const type = Number(r.transaction_type_id);
    //         if (type === 28) {
    //             t.monthlyInterest += dr;
    //         } else if (type === 31) {
    //             t.debitedPenalty += dr;
    //         } else if (type === 43 || type === 52) {
    //             t.creditedPenalty += cr;
    //         } else if (type === 18 || type === 99) {
    //             t.actualEmiCredit += cr;
    //         }
    //     }
    //     return result;
    // }

    // private async loadOtherCharges(
    //     accountIds: number[],
    // ): Promise<Record<number, number>> {
    //     const rows = (await this.rowModel.findAll({
    //         attributes: ['account_id', [fn('SUM', col('amountDr')), 'total']],
    //         where: {
    //             account_id: { [Op.in]: accountIds },
    //             transaction_type_id: {
    //                 [Op.notIn]: OTHER_CHARGE_EXCLUDED_TYPES,
    //             },
    //         },
    //         group: ['account_id'],
    //         raw: true,
    //     })) as unknown as AmountRow[];
    //     const result: Record<number, number> = {};
    //     for (const r of rows) {
    //         result[r.account_id] = Number(r.total || 0);
    //     }
    //     return result;
    // }

    // private async loadOtherReceived(
    //     accountIds: number[],
    //     todayStr: string,
    // ): Promise<Record<number, number>> {
    //     const before = this.helperService
    //         .dateSystem(todayStr)
    //         .addDays(1)
    //         .toString();
    //     const rows = (await this.rowModel.findAll({
    //         attributes: ['account_id', [fn('SUM', col('amountCr')), 'total']],
    //         where: {
    //             account_id: { [Op.in]: accountIds },
    //             transaction_type_id: {
    //                 [Op.notIn]: OTHER_RECEIVED_EXCLUDED_TYPES,
    //             },
    //             created_at: { [Op.lt]: before },
    //         },
    //         group: ['account_id'],
    //         raw: true,
    //     })) as unknown as AmountRow[];
    //     const result: Record<number, number> = {};
    //     for (const r of rows) {
    //         result[r.account_id] = Math.abs(Number(r.total || 0));
    //     }
    //     return result;
    // }

    // private async loadPremiumStats(
    //     accountIds: number[],
    //     todayStr: string,
    // ): Promise<Record<number, PremiumStats>> {
    //     const result: Record<number, PremiumStats> = {};
    //     for (const id of accountIds) {
    //         result[id] = {
    //             dueEmiCount: 0,
    //             totalEmiTillDate: 0,
    //             amountCreditedEMI: 0,
    //         };
    //     }

    //     const dueRows = (await this.premiumModel.findAll({
    //         attributes: ['account_id', [fn('COUNT', col('id')), 'cnt']],
    //         where: {
    //             account_id: { [Op.in]: accountIds },
    //             PaneltyCharged: 0,
    //             DueDate: { [Op.gte]: todayStr },
    //         },
    //         group: ['account_id'],
    //         raw: true,
    //     })) as unknown as CountRow[];
    //     for (const r of dueRows) {
    //         result[r.account_id].dueEmiCount = Number(r.cnt);
    //     }

    //     const tillRows = (await this.premiumModel.findAll({
    //         attributes: ['account_id', [fn('COUNT', col('id')), 'cnt']],
    //         where: {
    //             account_id: { [Op.in]: accountIds },
    //             DueDate: { [Op.lt]: todayStr },
    //         },
    //         group: ['account_id'],
    //         raw: true,
    //     })) as unknown as CountRow[];
    //     for (const r of tillRows) {
    //         result[r.account_id].totalEmiTillDate = Number(r.cnt);
    //     }

    //     const premiums = await this.premiumModel.findAll({
    //         attributes: ['account_id', 'Amount', 'Paid'],
    //         where: { account_id: { [Op.in]: accountIds } },
    //     });
    //     for (const p of premiums) {
    //         result[p.account_id].amountCreditedEMI += p.Amount * p.Paid;
    //     }
    //     return result;
    // }

    // private async loadDealerPenalty(
    //     dealerIds: number[],
    // ): Promise<Record<number, number>> {
    //     const result: Record<number, number> = {};
    //     if (!dealerIds.length) {
    //         return result;
    //     }
    //     const dealers = await this.dealerModel.findAll({
    //         attributes: ['id', 'loan_panelty_per_day'],
    //         where: { id: { [Op.in]: dealerIds } },
    //     });
    //     for (const d of dealers) {
    //         result[d.id] = d.loan_panelty_per_day
    //             ? parseFloat(d.loan_panelty_per_day)
    //             : 0;
    //     }
    //     return result;
    // }

    // private async loadClosingDaily(
    //     branchIds: number[],
    // ): Promise<Record<number, any>> {
    //     const result: Record<number, any> = {};
    //     if (!branchIds.length) {
    //         return result;
    //     }
    //     const closings = await this.closingModel.findAll({
    //         attributes: ['branch_id', 'daily'],
    //         where: { branch_id: { [Op.in]: branchIds } },
    //     });
    //     for (const c of closings) {
    //         if (result[c.branch_id] === undefined) {
    //             result[c.branch_id] = c.daily;
    //         }
    //     }
    //     return result;
    // }

    // // ---------------- calculations (AccountForPrint jaisa hi logic) ----------------
    // private async getUnPostedInterest(
    //     accJson: any,
    //     todayStr: string,
    // ): Promise<number> {
    //     if (!accJson.is_given_for_legal_process) {
    //         return 0;
    //     }
    //     const lastInterestTransaction = await this.rowModel.findOne({
    //         where: { transaction_type_id: 28, account_id: accJson.id },
    //         order: [['id', 'DESC']],
    //     });
    //     if (!lastInterestTransaction) {
    //         return 0;
    //     }
    //     const unPostedEmis = await this.premiumModel.findAll({
    //         where: {
    //             account_id: accJson.id,
    //             DueDate: {
    //                 [Op.gt]: lastInterestTransaction.created_at,
    //                 [Op.lt]: todayStr,
    //             },
    //         },
    //     });
    //     const createdAt = new MyDate(accJson.created_at);
    //     const emiNumbers = unPostedEmis
    //         .map((p) => {
    //             const due = new MyDate(p.DueDate);
    //             return (
    //                 (due.getFullYear() - createdAt.getFullYear()) * 12 +
    //                 (due.getMonth() - createdAt.getMonth())
    //             );
    //         })
    //         .sort((a, b) => a - b);

    //     const interest = this.calculateUnPostedInterest(
    //         accJson.Amount,
    //         accJson.scheme_json.Interest,
    //         accJson.totalEmiCount,
    //         emiNumbers[0],
    //         emiNumbers[emiNumbers.length - 1],
    //     );
    //     return Math.round(interest);
    // }

    // private calculateUnPostedInterest(
    //     principal: number,
    //     annualInterestRate: number,
    //     totalEMIs: number,
    //     startEMI: number,
    //     endEMI: number,
    // ): number {
    //     const ratePerEMI = annualInterestRate / 12 / 100;
    //     const emi =
    //         (principal * ratePerEMI * Math.pow(1 + ratePerEMI, totalEMIs)) /
    //         (Math.pow(1 + ratePerEMI, totalEMIs) - 1);
    //     let remainingBalance = principal;
    //     let totalInterest = 0;
    //     for (let i = 1; i <= endEMI; i++) {
    //         const interestForThisEMI = remainingBalance * ratePerEMI;
    //         const principalForThisEMI = emi - interestForThisEMI;
    //         if (i >= startEMI && i <= endEMI) {
    //             totalInterest += interestForThisEMI;
    //         }
    //         remainingBalance -= principalForThisEMI;
    //     }
    //     return totalInterest;
    // }

    // private monthlyInterestOf(account: any): number {
    //     return Math.round(
    //         (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
    //             (account.totalEmiCount + 1)) /
    //             account.totalEmiCount,
    //     );
    // }

    // private calculatePreCloserDiscount(account: any): number {
    //     let charge = 0;
    //     if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
    //         charge = Math.round(
    //             account.dueEmiCount *
    //                 ((this.monthlyInterestOf(account) * 60) / 100.0),
    //         );
    //     } else {
    //         const interestSum = this.calculateLastNEMIsInterest(
    //             account.Amount,
    //             account.scheme_json.Interest,
    //             account.totalEmiCount,
    //             account.dueEmiCount,
    //         );
    //         charge = Math.round((Math.round(interestSum) * 60) / 100.0);
    //     }
    //     return -charge;
    // }

    // private calculateForCloseCharge(account: any): number {
    //     if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
    //         const diffEmiCount =
    //             account.totalEmiCount - account.totalEmiTillDate;
    //         return Math.round(
    //             diffEmiCount * ((this.monthlyInterestOf(account) * 40) / 100.0),
    //         );
    //     }
    //     const interestSum = this.calculateLastNEMIsInterest(
    //         account.Amount,
    //         account.scheme_json.Interest,
    //         account.totalEmiCount,
    //         account.dueEmiCount,
    //     );
    //     return Math.round((interestSum * 40) / 100.0);
    // }

    // private async timeOverInterest(
    //     account: any,
    //     today: MyDate,
    // ): Promise<number> {
    //     const penaltyGrace = account.scheme_json.panelty_grace;
    //     const graceDays =
    //         penaltyGrace === null ||
    //         penaltyGrace === undefined ||
    //         penaltyGrace === ''
    //             ? 0
    //             : Number(penaltyGrace);

    //     const lastPremiumDate = new MyDate(account.lastPremiumDueDate).addDays(
    //         graceDays,
    //     );
    //     if (lastPremiumDate > today) {
    //         return 0;
    //     }

    //     let interest = 0;
    //     if (account.account_type === 'Loan Against Deposit') {
    //         interest = parseFloat(account.scheme_json.Interest);
    //     } else if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
    //         interest = 18;
    //     } else if (parseFloat(account.scheme_json.Interest) < 18) {
    //         interest = parseFloat(account.scheme_json.Interest);
    //     } else {
    //         interest = parseFloat(account.scheme_json.Interest) + 2;
    //     }

    //     const [balanceCr, balanceDr] = await Promise.all([
    //         this.accountService.getAccountBalanceAsOfDate(
    //             account,
    //             lastPremiumDate.toString(),
    //             'Cr',
    //         ),
    //         this.accountService.getAccountBalanceAsOfDate(
    //             account,
    //             lastPremiumDate.toString(),
    //             'Dr',
    //         ),
    //     ]);

    //     const afterLastBalanceRows = await this.rowModel.findAll({
    //         attributes: ['amountDr', 'amountCr', 'created_at'],
    //         where: {
    //             account_id: account.id,
    //             created_at: { [Op.gt]: lastPremiumDate.toString() },
    //         },
    //     });

    //     let balance = balanceDr - balanceCr;
    //     let firstDateToCheckDiff = lastPremiumDate;
    //     let timeOverCharge = 0;

    //     for (const tr of afterLastBalanceRows) {
    //         const trCreatedAt = new MyDate(tr.created_at);
    //         const dateDiff = trCreatedAt.daysDifference(
    //             firstDateToCheckDiff.getDate(),
    //         );
    //         firstDateToCheckDiff = trCreatedAt;
    //         timeOverCharge += Math.round(
    //             ((balance * (interest / 100)) / 365) * dateDiff,
    //         );
    //         balance = balance + tr.amountDr - tr.amountCr;
    //     }

    //     const daysDiff = today.daysDifference(firstDateToCheckDiff.getDate());
    //     timeOverCharge += Math.round(
    //         ((balance * (interest / 100)) / 365) * daysDiff,
    //     );

    //     return timeOverCharge ? timeOverCharge : 0;
    // }

    // private calculateLastNEMIsInterest(
    //     principal: number,
    //     annualInterestRate: number,
    //     totalEMIs: number,
    //     lastNEMIs: number,
    // ): number {
    //     const ratePerEMI = annualInterestRate / 12 / 100;
    //     const emi =
    //         (principal * ratePerEMI * Math.pow(1 + ratePerEMI, totalEMIs)) /
    //         (Math.pow(1 + ratePerEMI, totalEMIs) - 1);

    //     let remainingBalance = principal;
    //     let totalInterest = 0;

    //     for (let i = 1; i <= totalEMIs - lastNEMIs; i++) {
    //         const interestForThisEMI = remainingBalance * ratePerEMI;
    //         remainingBalance -= emi - interestForThisEMI;
    //     }
    //     for (let i = totalEMIs - lastNEMIs + 1; i <= totalEMIs; i++) {
    //         const interestForThisEMI = remainingBalance * ratePerEMI;
    //         totalInterest += Math.max(0, Math.round(interestForThisEMI));
    //         remainingBalance -= emi - interestForThisEMI;
    //     }
    //     return totalInterest;
    // }
}
