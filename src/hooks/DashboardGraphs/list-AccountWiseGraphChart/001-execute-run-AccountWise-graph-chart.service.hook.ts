import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BadRequestException } from '@nestjs/common'; // Import BadRequestException

@Injectable()
export class ListRunAccountCountWiseChart extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        // --- Extract and Validate Parameters ---
        const whereClause = previousData.fetchOptions.where as any;
        // const balanceSheetId = whereClause?.balance_sheet_id;
        const toDate = whereClause?.to_date;

        const sql: string = `
            WITH AccountNetChanges AS (
                -- Calculate the net change from transactions for each relevant account
                SELECT
                    tr.account_id,
                    SUM(COALESCE(tr.amountCr, 0) - COALESCE(tr.amountDr, 0)) AS net_transaction_change
                FROM
                    transaction_row tr
                WHERE
                    tr.created_at <= :toDate -- Use parameter binding
                    AND tr.balance_sheet_id = 1
                GROUP BY
                    tr.account_id
            ),
            FinalAccountBalances AS (
                -- Calculate the final balance for each account including opening balance
                SELECT
                    a.id,
                    a.SchemeGroup,
                    -- Calculate Net Balance: (Opening Cr - Opening Dr) + (Transaction Cr - Transaction Dr)
                    (COALESCE(a.OpeningBalanceCr, 0) - COALESCE(a.OpeningBalanceDr, 0))
                    + COALESCE(anc.net_transaction_change, 0)
                    AS balance
                FROM
                    accounts a
                -- Left join to include accounts with only opening balance and no transactions
                LEFT JOIN AccountNetChanges anc ON a.id = anc.account_id
                WHERE
                    a.scheme_json->>'$.balance_sheet_id' = '1' -- Adjust based on actual JSON structure and DB requirements
                    AND a.scheme_type NOT IN ('Default', 'Loan')
            )
            -- Final aggregation: Group by SchemeGroup and COUNT accounts based on balance sign
            SELECT
                SchemeGroup,
                -- Count accounts with a negative (Debit) final balance
                SUM(CASE WHEN balance < 0 THEN 1 ELSE 0 END) AS accountCountDr,
                -- Count accounts with a positive (Credit) final balance
                SUM(CASE WHEN balance > 0 THEN 1 ELSE 0 END) AS accountCountCr,
                -- Total count of accounts in the group with a non-zero balance
                COUNT(id) AS totalAccountCount
            FROM
                FinalAccountBalances
            WHERE
                balance != 0 -- Exclude accounts with a zero final balance before grouping
            GROUP BY
                SchemeGroup
            HAVING
                COUNT(id) > 0 -- Optional: Only include groups that have at least one account with non-zero balance
            ORDER BY
                SchemeGroup;
        `;

        // --- Prepare Replacements for Parameter Binding ---
        const replacements: {
            toDate: string;
        } = {
            toDate: `${toDate}`, // Ensure matching time logic with BS hook if needed
        };

        // --- Execute Query ---
        try {
            const results = await this.sequelize.query(sql, {
                replacements: replacements,
                type: QueryTypes.SELECT,
            });
            return results;
        } catch (error) {
            console.error(
                'Error executing ListRunAccountCountWiseChart SQL:',
                error,
            );
            throw error; // Re-throw the error to be handled upstream
        }
    }
}
