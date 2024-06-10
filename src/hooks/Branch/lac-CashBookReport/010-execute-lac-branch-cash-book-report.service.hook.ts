import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';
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
        console.log('previousData', previousData.fetchOptions);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        const branch_id = previousData.fetchOptions['branch_id'];

        const conditions = [];

        if (branch_id) {
            conditions.push(`tr.branch_id = ${branch_id}`);
        }
        conditions.push(`a.scheme_name = 'CASH Account'`);

        const transactionConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        const sql = `
            SELECT
                tr.account_id AS accountId,
                a.AccountNumber,
                a.scheme_name,
                (
                    (SELECT COALESCE(SUM(tr.amountCr), 0)
                     FROM transaction_row tr
                     INNER JOIN transactions t ON t.id = tr.transaction_id
                     WHERE tr.account_id = a.id AND t.created_at < '${from_date}')
                    + a.OpeningBalanceCr
                ) AS TotalCr,
                (
                    (SELECT COALESCE(SUM(tr.amountDr), 0)
                     FROM transaction_row tr
                     INNER JOIN transactions t ON t.id = tr.transaction_id
                     WHERE tr.account_id = a.id AND t.created_at < '${from_date}')
                    + a.OpeningBalanceDr
                ) AS TotalDr,
                (
                    (SELECT COALESCE(SUM(tr.amountCr), 0)
                     FROM transaction_row tr
                     INNER JOIN transactions t ON t.id = tr.transaction_id
                     WHERE tr.account_id = a.id AND t.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59')
                ) AS CurrentPeriodCr,
                (
                    (SELECT COALESCE(SUM(tr.amountDr), 0)
                     FROM transaction_row tr
                     INNER JOIN transactions t ON t.id = tr.transaction_id
                     WHERE tr.account_id = a.id AND t.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59')
                ) AS CurrentPeriodDr
            FROM
                transaction_row tr
            INNER JOIN
                accounts a ON tr.account_id = a.id
            WHERE
                tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59'
                ${transactionConditions}
            GROUP BY
                tr.account_id, a.AccountNumber, a.scheme_name, a.OpeningBalanceCr, a.OpeningBalanceDr
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data.map((row: any) => ({
                ...row,
                BalanceCurrentPeriod: row.CurrentPeriodCr - row.CurrentPeriodDr,
            })),
        };
    }
}
