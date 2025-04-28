import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunAccountAmountWiseChart extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        // Extract toDate safely
        const toDate = (previousData.fetchOptions.where as any)?.to_date;

        // Append time part for <= comparison

        const sql: string = `
            WITH RelevantTransactions AS (
                -- Select aggregated transaction data based on Query 1's transaction filters
                SELECT
                    tr.account_id,
                    SUM(tr.amountDr) AS totalDr,
                    SUM(tr.amountCr) AS totalCr
                FROM
                    transaction_row tr
                WHERE
                    -- Use the date from Query 1
                    tr.created_at <= :toDate
                    -- Use the transaction filter from Query 1
                    AND tr.balance_sheet_id = 2
                GROUP BY
                    tr.account_id
            )
            SELECT
                -- Group by SchemeGroup like Query 1
                a.SchemeGroup,
                a.scheme_sub_type,
                SUM(
                    COALESCE(rt.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0)
                ) AS totalDr,
                SUM(
                    COALESCE(rt.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)
                ) AS totalCr,
                -- Use the logically correct finalBalance calculation structure (like original Query 2)
                ABS(
                    SUM(COALESCE(rt.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
                    SUM(COALESCE(rt.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0))
                ) AS finalBalance
            FROM
                accounts a
            -- LEFT JOIN to include accounts even if they have no transactions in the period
            LEFT JOIN
                RelevantTransactions rt ON a.id = rt.account_id
            WHERE
               -- a.SchemeGroup = 'Loan'
               a.scheme_type NOT IN ('Default','DDS','SavingAndCurrent','FixedAndMis','Recurring')
                
            GROUP BY
                -- Group by scheme_sub_type like Query 1
                a.scheme_sub_type
            HAVING
                -- Filter out zero balances using the full calculation (safer than alias)
                ABS(
                    SUM(COALESCE(rt.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
                    SUM(COALESCE(rt.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0))
                ) != 0
            ORDER BY
                -- Order by SchemeGroup like Query 1
               -- a.SchemeGroup; 
                a.scheme_sub_type; 
        `;

        const results = await this.sequelize.query(sql, {
            replacements: { toDate: toDate }, // Pass parameter safely
            type: QueryTypes.SELECT,
            // Consider adding logging or plain format for debugging
            // plain: false,
            // logging: console.log,
        });

        return results;
    }
}
