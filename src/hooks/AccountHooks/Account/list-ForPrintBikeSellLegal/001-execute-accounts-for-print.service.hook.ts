import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { Op, fn, col } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import Premium from 'src/models/Premium';
import { AccountService } from 'src/account/account.service';
import {
    TRA_PENAL_INTEREST_AMOUNT_DEBIT,
    TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { Dealer } from 'src/models/Dealer';
import { MyDate } from 'src/helper/my-date';
import Closing from 'src/models/Closing';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src';
import { UserDTO } from 'src/dto/user-token.dto';

interface BikeSellRoundOffRow {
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

@Injectable()
export class AccountBikeSellForPrint extends BaseHook {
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
        private accountService: AccountService,
    ) {
        super();
    }

    // Endpoint entry point (frontend isi ko hit karega)
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const whereClause = previousData.fetchOptions.where as any;
        const raw = whereClause.AccountNumbers ?? whereClause.AccountNumber;
        const accountNumbers: string[] = Array.isArray(raw) ? raw : [raw];

        // transaction jaan bujhkar pass nahi kar rahe: read-only hai,
        // aur same transaction pe parallel queries risky hoti hain
        return this.executeLightForBikeSell(
            accountNumbers,
            previousData.user.workingDate,
        );
    }

    async executeLightForBikeSell(
        accountNumbers: string[],
        today: MyDate,
        transaction?: Transaction,
    ): Promise<BikeSellRoundOffRow[]> {
        const accounts = await this.accountModel.findAll({
            attributes: [
                'id',
                'AccountNumber',
                'Amount',
                'scheme_json',
                'dealer_id',
                'branch_id',
                'CurrentBalanceDr',
                'CurrentBalanceCr',
                'OpeningBalanceDr',
                'OpeningBalanceCr',
            ],
            where: { AccountNumber: { [Op.in]: accountNumbers } },
        });

        if (!accounts.length) {
            return [];
        }

        const accountIds = accounts.map((a) => a.id);

        // --- memo type ids: poore batch ke liye sirf ek baar ---
        const gstMemoRecords = await this.memoModel.findAll({
            where: {
                memorandum_type: {
                    [Op.notIn]: [
                        TRA_PENAL_INTEREST_AMOUNT_DEBIT,
                        TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
                    ],
                },
            },
            attributes: ['id'],
            raw: true,
        });
        const penaltyMemoRecords = await this.memoModel.findAll({
            where: {
                memorandum_type: {
                    [Op.in]: [
                        TRA_PENAL_INTEREST_AMOUNT_DEBIT,
                        TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
                    ],
                },
            },
            attributes: ['id'],
            raw: true,
        });
        const gstSet = new Set<number>(gstMemoRecords.map((m) => m.id));
        const penSet = new Set<number>(penaltyMemoRecords.map((m) => m.id));

        // --- saare accounts ki memo rows ek hi grouped query me ---
        const memoRows = (await this.memoRowModel.findAll({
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

        const memoTotalsByAccount: Record<number, MemoTotals> = {};
        for (const r of memoRows) {
            if (!memoTotalsByAccount[r.account_id]) {
                memoTotalsByAccount[r.account_id] = {
                    gstCr: 0,
                    gstDr: 0,
                    penDr: 0,
                    penCr: 0,
                };
            }
            const t = memoTotalsByAccount[r.account_id];
            const cr = Number(r.cr || 0);
            const dr = Number(r.dr || 0);
            if (gstSet.has(r.memorandum_transaction_id)) {
                t.gstCr += cr;
                t.gstDr += dr;
            }
            if (penSet.has(r.memorandum_transaction_id)) {
                t.penDr += dr;
                t.penCr += cr;
            }
        }

        const results = await Promise.all(
            accounts.map((account) =>
                this.processAccountForBikeSell(
                    account,
                    today,
                    memoTotalsByAccount[account.id] || {
                        gstCr: 0,
                        gstDr: 0,
                        penDr: 0,
                        penCr: 0,
                    },
                    transaction,
                ),
            ),
        );

        return results;
    }

    private async processAccountForBikeSell(
        account: Account,
        today: MyDate,
        memo: MemoTotals,
        transaction?: Transaction,
    ): Promise<BikeSellRoundOffRow> {
        const accJson: any = account.toJSON();

        // --- Group 1: counts / dates ---
        const [totalEmiCount, dueEmiCount] = await Promise.all([
            this.accountService.getPremiumsCount(accJson.id, transaction),
            this.premiumModel.count({
                where: {
                    account_id: accJson.id,
                    PaneltyCharged: 0,
                    DueDate: { [Op.gte]: today.toString() },
                },
            }),
        ]);
        const lastPremiumDueDate = await this.accountService.getLastPremiumDate(
            accJson.id,
            transaction,
        );
        const firstPremium = await this.premiumModel.findOne({
            where: { account_id: accJson.id },
            order: [['DueDate', 'ASC']],
            transaction,
        });
        accJson.totalEmiCount = totalEmiCount;
        accJson.dueEmiCount = dueEmiCount;
        accJson.lastPremiumDueDate = lastPremiumDueDate;
        accJson.first_premium_date = firstPremium ? firstPremium.DueDate : null;

        // --- Group 2: other charges / received / emi till date ---
        const [otherCharges, otherReceived, totalEmiTillDate] =
            await Promise.all([
                this.accountService.getOtherCharges(accJson.id, transaction),
                this.accountService.getOtherReceived(
                    accJson,
                    transaction,
                    today.toString(),
                ),
                this.premiumModel.count({
                    where: {
                        account_id: accJson.id,
                        DueDate: { [Op.lt]: today.toString() },
                    },
                }),
            ]);
        const dealer = await this.dealerModel.findOne({
            attributes: ['id', 'loan_panelty_per_day'],
            where: { id: accJson.dealer_id },
            transaction,
        });
        const closing = await this.closingModel.findOne({
            attributes: ['daily'],
            where: { branch_id: accJson.branch_id },
            transaction,
        });
        accJson.other_charges = otherCharges;
        accJson.OtherReceived = otherReceived;
        accJson.totalEmiTillDate = totalEmiTillDate;
        accJson.loan_panelty_per_day = dealer?.loan_panelty_per_day
            ? parseFloat(dealer.loan_panelty_per_day)
            : 0;
        accJson.daily = new MyDate(closing.daily);
        accJson.uncounted_panelty_days =
            today.daysDifference(accJson.daily.getDate()) - 1;
        accJson.unPostedPenalty =
            accJson.uncounted_panelty_days * accJson.loan_panelty_per_day;

        // --- Memo totals: pehle se batch me nikaale hue ---
        accJson.gst_amount_cr = memo.gstCr;
        accJson.gst_amount_dr = memo.gstDr;
        accJson.gst_due = accJson.gst_amount_dr - accJson.gst_amount_cr;
        accJson.memorandumPenalty = memo.penDr;
        accJson.memorandumPenaltyReceived = memo.penCr;

        // --- Group 4: penalty sums ---
        const [creditedPenaltyRaw, debitedPenaltyRaw] = await Promise.all([
            this.rowModel.sum('amountCr', {
                where: {
                    account_id: accJson.id,
                    transaction_type_id: { [Op.in]: [43, 52] },
                },
                transaction,
            }),
            this.rowModel.sum('amountDr', {
                where: { account_id: accJson.id, transaction_type_id: 31 },
                transaction,
            }),
        ]);
        accJson.AmountCreditedPenalty = creditedPenaltyRaw || 0;
        accJson.AmountDebitedPenalty = debitedPenaltyRaw || 0;
        accJson.totalPenalty = accJson.AmountDebitedPenalty;

        // --- Group 6: monthly interest + premiums ---
        const monthlyInterestAmount = await this.rowModel.sum('amountDr', {
            where: { transaction_type_id: 28, account_id: accJson.id },
            transaction,
        });
        const premiums = await this.premiumModel.findAll({
            where: { account_id: accJson.id },
            transaction,
        });
        accJson.monthly_interest_amount = monthlyInterestAmount;
        accJson.AmountCreditedEMI = premiums.reduce(
            (sum, p) => sum + p.Amount * p.Paid,
            0,
        );

        accJson.AmountCreditedTotal =
            accJson.AmountCreditedEMI +
            accJson.AmountCreditedPenalty +
            accJson.memorandumPenaltyReceived +
            accJson.OtherReceived +
            accJson.gst_amount_cr;

        accJson.preCloserDiscount = this.calculatePreCloserDiscount(accJson);

        // --- interestSum -> AmountDebitedTotal ---
        let interestSum = 0;
        if (accJson.scheme_json.ReducingOrFlatRate === 'Flat') {
            const monthlyInterest = Math.round(
                (((accJson.Amount * (accJson.scheme_json.Interest / 100)) /
                    12) *
                    (accJson.totalEmiCount + 1)) /
                    accJson.totalEmiCount,
            );
            interestSum = Math.round(
                accJson.totalEmiTillDate * monthlyInterest,
            );
        } else {
            interestSum = this.calculateLastNEMIsInterest(
                accJson.Amount,
                accJson.scheme_json.Interest,
                accJson.totalEmiCount,
                accJson.totalEmiTillDate,
            );
        }

        accJson.AmountDebitedTotal = Math.round(
            accJson.Amount +
                interestSum +
                accJson.totalPenalty +
                accJson.memorandumPenalty +
                accJson.other_charges +
                accJson.gst_amount_dr +
                Math.abs(accJson.preCloserDiscount),
        );

        accJson.AmountBalance =
            accJson.AmountDebitedTotal - accJson.AmountCreditedTotal.toFixed();

        // --- time over interest / forCloseCharge ---
        accJson.time_over_interest = await this.timeOverInterest(
            accJson,
            today,
            transaction,
        );

        if (accJson.time_over_interest > 0) {
            accJson.forCloseCharge = 0;
        } else {
            accJson.forCloseCharge = this.calculateForCloseCharge(accJson);
        }

        if (accJson.scheme_json.ReducingOrFlatRate !== 'Flat') {
            const withoutCharge = accJson.AmountBalance;
            accJson.forCloseCharge =
                accJson.time_over_interest > 0
                    ? 0
                    : Number(withoutCharge) * 0.05;
            accJson.forCloseCharge = accJson.forCloseCharge.toFixed(2);
        }

        accJson.AmountDebitedTotalForBIkeSell =
            accJson.Amount +
            accJson.monthly_interest_amount +
            accJson.totalPenalty +
            accJson.memorandumPenalty +
            // accJson.unPostedPenalty +
            accJson.other_charges +
            accJson.gst_amount_dr;

        let forCloseAmountForBikeSell =
            Number(accJson.AmountDebitedTotalForBIkeSell) -
            Number(accJson.AmountCreditedTotal);
        // +
        // Number(accJson.time_over_interest) +
        // Number(accJson.forCloseCharge) +
        // Math.abs(Number(accJson.preCloserDiscount))
        forCloseAmountForBikeSell = Number(
            Math.round(forCloseAmountForBikeSell).toFixed(3),
        );

        const roundOff = Math.ceil(forCloseAmountForBikeSell / 1000) * 1000;
        // console.log('forCloseAmountForBikeSell', forCloseAmountForBikeSell);
        // console.log('accJson.gst_amount_dr', accJson.gst_amount_dr);
        // console.log('accJson.gst_amount_cr', accJson.gst_amount_cr);
        // console.log('accJson.memorandumPenalty', accJson.memorandumPenalty);
        // console.log('AccountNumber', accJson.AccountNumber);
        // console.log(
        //     'accJson.memorandumPenaltyReceived',
        //     accJson.memorandumPenaltyReceived,
        // );
        // throw new Error('vdff');
        return {
            id: accJson.id,
            AccountNumber: accJson.AccountNumber,
            forCloseAmountForBikeSellRoundOff: roundOff,
        };
    }

    public calculateForCloseCharge(account: any): number {
        const diffEmiCount = account.totalEmiCount - account.totalEmiTillDate;
        const monthlyInterest = Math.round(
            (((account.Amount * (account.scheme_json.Interest / 100)) / 12) *
                (account.totalEmiCount + 1)) /
                account.totalEmiCount,
        );

        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            return Math.round(diffEmiCount * ((monthlyInterest * 40) / 100.0));
        }
        const amount =
            account.CurrentBalanceDr +
            account.OpeningBalanceDr -
            (account.CurrentBalanceCr + account.OpeningBalanceCr);
        return (amount + account.gst_due) * 0.05;
    }

    public calculatePreCloserDiscount(account: any): number {
        let forCloseCharge = 0;
        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            const monthlyInterest = Math.round(
                (((account.Amount * (account.scheme_json.Interest / 100)) /
                    12) *
                    (account.totalEmiCount + 1)) /
                    account.totalEmiCount,
            );
            forCloseCharge = Math.round(
                account.dueEmiCount * ((monthlyInterest * 60) / 100.0),
            );
        } else if (
            account.scheme_json.ReducingPreClosureInterestCal ===
            'Remaining Interest'
        ) {
            const interestSum = this.calculateLastNEMIsInterest(
                account.Amount,
                account.scheme_json.Interest,
                account.totalEmiCount,
                account.tillDateEmiCount,
            );
            forCloseCharge = Math.round((interestSum * 60) / 100.0);
        }
        return -forCloseCharge;
    }

    public async timeOverInterest(
        account: any,
        today: MyDate,
        transaction?: Transaction,
    ): Promise<number> {
        let timeOverCharge = 0;
        const lastPremiumDate = new MyDate(account.lastPremiumDueDate);
        let interest = 0;

        if (account.scheme_json.ReducingOrFlatRate === 'Flat') {
            interest = 18;
        } else if (parseFloat(account.scheme_json.Interest) < 18) {
            interest = parseFloat(account.scheme_json.Interest);
        } else {
            interest = parseFloat(account.scheme_json.Interest) + 2;
        }

        if (lastPremiumDate > today) {
            return 0;
        }

        const balanceCr = await this.accountService.getAccountBalanceAsOfDate(
            account,
            lastPremiumDate.toString(),
            'Cr',
        );
        const afterLastBalanceRows = await this.rowModel.findAll({
            where: {
                account_id: account.id,
                created_at: { [Op.gt]: lastPremiumDate.toString() },
            },
            transaction,
        });

        let balance = account.AmountDebitedTotal - balanceCr;
        let firstDateToCheckDiff = lastPremiumDate;

        for (const tr of afterLastBalanceRows) {
            const trCreatedAt = new MyDate(tr.created_at);
            const endDate = trCreatedAt <= today ? trCreatedAt : today;
            const dateDiff = endDate.daysDifference(
                firstDateToCheckDiff.getDate(),
            );
            firstDateToCheckDiff = endDate;
            timeOverCharge += Math.round(
                ((balance * (interest / 100)) / 365) * dateDiff,
            );
            balance = balance + tr.amountDr - tr.amountCr;
            if (trCreatedAt > today) {
                break;
            }
        }

        if (firstDateToCheckDiff < today) {
            const finalDateDiff = today.daysDifference(
                firstDateToCheckDiff.getDate(),
            );
            timeOverCharge += Math.round(
                ((balance * (interest / 100)) / 365) * finalDateDiff,
            );
        }

        return timeOverCharge ? timeOverCharge : 0;
    }

    public calculateLastNEMIsInterest(
        principal,
        annualInterestRate,
        totalEMIs,
        lastNEMIs,
    ) {
        const ratePerEMI = annualInterestRate / 12 / 100;
        const emi =
            (principal * ratePerEMI * Math.pow(1 + ratePerEMI, totalEMIs)) /
            (Math.pow(1 + ratePerEMI, totalEMIs) - 1);

        let remainingBalance = principal;
        let totalInterest = 0;

        for (let i = 1; i <= lastNEMIs; i++) {
            const interestForThisEMI = Number(remainingBalance * ratePerEMI);
            totalInterest += interestForThisEMI;
            remainingBalance -= emi - interestForThisEMI;
        }

        return totalInterest;
    }
}
