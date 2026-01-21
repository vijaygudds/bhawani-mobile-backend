import { Injectable } from '@nestjs/common';
import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import {
    INTEREST_PAID_ON,
    SPACE,
    TRA_INTEREST_POSTING_IN_SAVINGS,
} from 'src/dto/constants';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Account from 'src/models/Account';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { TransactionService } from 'src/transaction/transaction.service';
import Closing from 'src/models/Closing';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class CheckAccountCloseRequestOnSavingAccount extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        private accountService: AccountService,
        @InjectModel(Closing)
        private closingModel: typeof Closing,
        private qnatkControllerService: BhawaniQnatkControllerService,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<SavingAccount, any, UserDTO>,
        transaction: Transaction,
    ) {
        // return previousData;
        if (
            previousData.data.deactivatedSavingAccount &&
            previousData.data.postInterest
        ) {
            // amount = previousData.data.Amount;
            const onDate = previousData.user.workingDate.addDays(-1).toString();
            const branch_id = previousData.user.branch_id;
            const account_id = previousData.modelInstance.id;

            // Get last half yearly closing date
            const closing = await this.closingModel.findOne({
                attributes: ['halfyearly'],
                where: { branch_id: branch_id },
                transaction,
            });

            const lastHalfYearlyClosingDate =
                closing.halfyearly.toLocaleString().split(' ')[0] + ' 23:59:59';

            // Calculate pending interest for this account
            const pendingInterest = await this.calculatePendingInterest(
                account_id,
                lastHalfYearlyClosingDate,
                onDate,
                transaction,
            );
            // throw new Error('Saving Close request');

            console.log('Pending Interest:', pendingInterest);

            const narration =
                ' Interest posting in Saving Account' +
                SPACE +
                previousData.modelInstance.AccountNumber;
            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_INTEREST_POSTING_IN_SAVINGS,
                ),
                previousData.user.branch_id,
                narration,
                previousData.user.workingDate.toString(false),
                previousData.user.id,
                false,
                transaction,
                previousData.modelInstance.id,
                previousData.data.transaction_reference_type,
                previousData.data.transaction_reference,
            );
            const debitAccount =
                await this.accountService.getAccountByAccountNumber(
                    previousData.user.branch.Code +
                        SPACE +
                        INTEREST_PAID_ON +
                        SPACE +
                        previousData.modelInstance.scheme_name,
                    transaction,
                );
            console.log(debitAccount.AccountNumber);
            // throw new Error('debit');
            await trans.addDebitAccount(
                debitAccount.AccountNumber,
                pendingInterest,
            );
            await trans.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                pendingInterest,
            );

            previousData.data.transaction_uuid = trans.uuid;
            previousData.data.transaction_id = await trans.execute();
            await previousData.modelInstance.reload({ transaction });
        }
        return previousData;
    }

    /**
     * Calculate pending interest for a specific account from last half yearly closing to current date
     */
    private async calculatePendingInterest(
        account_id: number,
        lastHalfYearlyClosingDate: string,
        onDate: string,
        transaction: Transaction,
    ): Promise<number> {
        // Get account details including interest rate
        const accountQuery = `
            SELECT 
                a.id,
                a.AccountNumber,
                CAST(a.scheme_json->>'$.Interest' AS DECIMAL(10,2)) AS InterestRate,
                a.OpeningBalanceCr,
                a.OpeningBalanceDr
            FROM accounts a
            WHERE a.id = ${account_id}
        `;

        const [accountResult] = await this.sequelize.query(accountQuery, {
            transaction,
            type: QueryTypes.SELECT,
        });

        if (!accountResult) {
            return 0;
        }

        const { InterestRate, OpeningBalanceCr, OpeningBalanceDr } =
            accountResult as any;

        // Calculate opening balance as of last half yearly closing
        const openingBalanceQuery = `
            SELECT 
                IFNULL(SUM(tr.amountCr - tr.amountDr), 0) AS TransactionBalance
            FROM transaction_row tr
            WHERE tr.account_id = ${account_id} 
            AND tr.created_at <= '${lastHalfYearlyClosingDate}'
        `;

        const [openingBalanceResult] = await this.sequelize.query(
            openingBalanceQuery,
            { transaction, type: QueryTypes.SELECT },
        );

        const transactionBalance =
            (openingBalanceResult as any).TransactionBalance || 0;
        const openingBalance =
            parseFloat(OpeningBalanceCr) -
            parseFloat(OpeningBalanceDr) +
            transactionBalance;

        // Get all transactions from last half yearly closing to current date
        const transactionsQuery = `
            SELECT 
                tr.created_at AS TransactionDate,
                tr.amountDr,
                tr.amountCr
            FROM transaction_row tr
            WHERE tr.account_id = ${account_id}
            AND tr.created_at > '${lastHalfYearlyClosingDate}'
            AND tr.created_at <= '${onDate}'
            ORDER BY tr.created_at
        `;

        const transactions = (await this.sequelize.query(transactionsQuery, {
            transaction,
            type: QueryTypes.SELECT,
        })) as any[];

        // Build running balance array with dates (DATE only, no time)
        const balanceRecords = [];

        // Add opening balance record - day after last closing
        const startDate = new Date(lastHalfYearlyClosingDate);
        startDate.setDate(startDate.getDate() + 1);
        startDate.setHours(0, 0, 0, 0); // Reset time to midnight

        balanceRecords.push({
            date: startDate,
            balance: openingBalance,
        });

        // Add transaction records
        let runningBalance = openingBalance;
        for (const txn of transactions) {
            runningBalance += txn.amountCr - txn.amountDr;
            const txnDate = new Date(txn.TransactionDate);
            txnDate.setHours(0, 0, 0, 0); // Reset time to midnight
            balanceRecords.push({
                date: txnDate,
                balance: runningBalance,
            });
        }

        // Calculate interest for each balance period
        let totalInterest = 0;
        const endDate = new Date(onDate);
        endDate.setHours(0, 0, 0, 0); // Reset time to midnight
        endDate.setDate(endDate.getDate() + 1); // Day after current date

        for (let i = 0; i < balanceRecords.length; i++) {
            const record = balanceRecords[i];
            const nextDate =
                i < balanceRecords.length - 1
                    ? balanceRecords[i + 1].date
                    : endDate;

            // Calculate days held - now accurate since we're using date only
            const daysHeld = Math.round(
                (nextDate.getTime() - record.date.getTime()) /
                    (1000 * 60 * 60 * 24),
            );

            // Calculate interest: (Balance * Rate / 36500) * Days
            const periodInterest =
                ((record.balance * InterestRate) / 36500) * daysHeld;
            totalInterest += periodInterest;

            const fromDateStr = record.date.toISOString().split('T')[0];
            const toDateStr = nextDate.toISOString().split('T')[0];
            console.log(
                `Period: ${fromDateStr} to ${toDateStr}, Days: ${daysHeld}, Balance: ${record.balance.toFixed(
                    2,
                )}, Interest: ${periodInterest.toFixed(2)}`,
            );
        }

        return Math.round(totalInterest * 100) / 100; // Round to 2 decimal places
    }
}
