import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';

@Injectable()
export class LACBranchCASHBookReport extends BaseHook {
    constructor(
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        const branch_id = previousData.fetchOptions['branch_id'];

        const conditions = [];

        if (branch_id) {
            conditions.push(`tr.branch_id = :branch_id`);
        }
        conditions.push(`a.scheme_name = 'CASH Account'`);

        const transactionConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        // Calculate opening balances
        const openingBalancesSql = `
            SELECT
                a.id AS accountId,
                a.AccountNumber,
                a.scheme_name,
                SUM(CASE WHEN tr.created_at < :from_date THEN tr.amountCr ELSE 0 END) + a.OpeningBalanceCr AS OpeningBalanceCr,
                SUM(CASE WHEN tr.created_at < :from_date THEN tr.amountDr ELSE 0 END) + a.OpeningBalanceDr AS OpeningBalanceDr
            FROM
                transaction_row tr
            INNER JOIN
                accounts a ON tr.account_id = a.id
            WHERE
                tr.created_at < :from_date
                ${transactionConditions}
            GROUP BY
                a.id, a.AccountNumber, a.scheme_name, a.OpeningBalanceCr, a.OpeningBalanceDr
        `;

        const openingBalancesData = (await this.sequelize.query(
            openingBalancesSql,
            {
                type: QueryTypes.SELECT,
                replacements: { from_date, branch_id },
            },
        )) as any[];

        // Get transactions within the date range
        const transactionsSql = `
            SELECT
                tr.account_id AS accountId,
                tr.amountCr,
                tr.amountDr,
                tr.created_at
            FROM
                transaction_row tr
            INNER JOIN
                accounts a ON tr.account_id = a.id
            LEFT JOIN
                transactions t ON t.id = tr.transaction_id
            WHERE
                t.created_at BETWEEN :from_date AND :to_date
                ${transactionConditions}
            ORDER BY
                t.created_at ASC
        `;

        const transactionsData = (await this.sequelize.query(transactionsSql, {
            type: QueryTypes.SELECT,
            replacements: {
                from_date,
                to_date: `${to_date} 23:59:59`,
                branch_id,
            },
        })) as any[];

        // Calculate running balances
        const accountBalances = {} as any;

        transactionsData.forEach((transaction) => {
            if (!accountBalances[transaction.accountId]) {
                const openingBalance = openingBalancesData.find(
                    (ob) => ob.accountId === transaction.accountId,
                );
                accountBalances[transaction.accountId] = {
                    currentCr: openingBalance
                        ? openingBalance.OpeningBalanceCr
                        : 0,
                    currentDr: openingBalance
                        ? openingBalance.OpeningBalanceDr
                        : 0,
                    transactions: [],
                };
            }

            accountBalances[transaction.accountId].currentCr +=
                transaction.amountCr;
            accountBalances[transaction.accountId].currentDr +=
                transaction.amountDr;
            const runningBalance =
                accountBalances[transaction.accountId].currentCr -
                accountBalances[transaction.accountId].currentDr;

            accountBalances[transaction.accountId].transactions.push({
                ...transaction,
                runningBalance,
            });
        });

        // Format the final result
        const result = {
            count: transactionsData.length,
            OpeningBalanceCr: openingBalancesData.reduce(
                (sum, ob) => sum + ob.OpeningBalanceCr,
                0,
            ),
            OpeningBalanceDr: openingBalancesData.reduce(
                (sum, ob) => sum + ob.OpeningBalanceDr,
                0,
            ),
            rows: [],
        };

        Object.values(accountBalances).forEach((account: any) => {
            result.rows.push(...account.transactions);
        });

        return result;
    }
}
