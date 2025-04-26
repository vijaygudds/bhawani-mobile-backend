import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunAccountCountWiseChart extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        // Extract parameters
        const toDate = (previousData.fetchOptions.where as any)?.to_date;
        // Consider adding default or error handling if toDate is missing
        if (!toDate) {
            throw new Error("'to_date' is required in fetchOptions.where");
        }
        // Potentially extract other filters if needed for the optimized query
        // const branch_id = (previousData.fetchOptions.where as any)?.branch_id;
        // const balanceSheetId = (previousData.fetchOptions.where as any)?.balance_sheet_id || '1'; // Default or get from input

        // --- Optimized SQL Query ---
        // IMPORTANT: Ensure indexes exist:
        // 1. transaction_row(account_id, created_at)
        // 2. accounts(id), accounts(scheme_type)
        // 3. Potentially index for accounts.scheme_json->>'$.balance_sheet_id' (DB specific)
        const sql: string = `
            WITH AccountNetChanges AS (
                SELECT
                    tr.account_id,
                    SUM(COALESCE(tr.amountCr, 0) - COALESCE(tr.amountDr, 0)) AS net_transaction_change
                FROM
                    transaction_row tr
                INNER JOIN accounts a ON tr.account_id = a.id
                                     AND a.scheme_json->>'$.balance_sheet_id' = '1' -- Adjust based on actual JSON structure and DB requirements
                                     AND a.scheme_type NOT IN ('Default', 'Loan')
                WHERE
                    tr.created_at <= :toDate -- Use parameter binding
                GROUP BY
                    tr.account_id
            ),
            FinalAccountBalances AS (
                SELECT
                    a.id,
                    a.SchemeGroup,
                    (COALESCE(a.OpeningBalanceCr, 0) - COALESCE(a.OpeningBalanceDr, 0)) -- Net Opening Balance
                    + COALESCE(anc.net_transaction_change, 0) -- Add Net Transaction Change
                    AS balance
                FROM
                    accounts a
                LEFT JOIN AccountNetChanges anc ON a.id = anc.account_id
                WHERE
                    a.scheme_json->>'$.balance_sheet_id' = '1' -- Adjust based on actual JSON structure and DB requirements
                    AND a.scheme_type NOT IN ('Default', 'Loan')
            )
            SELECT
                SchemeGroup,
                COUNT(id) AS accountCount,
                SUM(CASE WHEN balance < 0 THEN -balance ELSE 0 END) AS totalDr,
                SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS totalCr,
                SUM(ABS(balance)) AS finalBalance
            FROM
                FinalAccountBalances
            WHERE
                balance != 0 -- Exclude accounts with zero final balance
            GROUP BY
                SchemeGroup
            ORDER BY -- Optional: Add an order for consistent results
                SchemeGroup;
        `;

        try {
            const results = await this.sequelize.query(sql, {
                replacements: {
                    toDate: toDate,
                    // balanceSheetId: balanceSheetId // Add if you parameterize balance_sheet_id
                },
                type: QueryTypes.SELECT,
            });
            return results;
        } catch (error) {
            console.error(
                'Error executing ListRunAccountCountWiseChart SQL:',
                error,
            );
            // Consider throwing a more specific error or returning a structured error response
            throw error;
        }
    }
}
