import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunBalanceSheetAccountsList extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData PANDL', previousData.fetchOptions);
        // throw new Error(`ListRunBalanceSheetAccountsList`);
        const branchId = (previousData.fetchOptions as any).branch_id;
        const schemeId = previousData.fetchOptions['scheme_id'];
        const schemeGroupArray = previousData.fetchOptions['SchemeGroup'];
        const pandlGroupArray = previousData.fetchOptions['PAndLGroup'];

        const fromDate = (previousData.fetchOptions as any).fromDate;
        const toDate = (previousData.fetchOptions as any).toDate;

        const limit = previousData.fetchOptions.limit;
        const offset = previousData.fetchOptions.offset;
        const sortBy = previousData.fetchOptions['sortBy'];
        const sortByDescending = previousData.fetchOptions['sortByDescending'];

        // Build conditions array
        const conditions = [];

        // Add branch condition only if branchId is defined
        if (branchId !== undefined) {
            conditions.push(`accounts.branch_id = ${branchId}`);
        }

        // Add scheme conditions
        if (schemeId) {
            conditions.push(`accounts.scheme_id = ${schemeId}`);
        }
        if (schemeGroupArray) {
            const quotedSchemeGroup = schemeGroupArray
                .map((group) => `'${group.trim()}'`)
                .join(',');
            conditions.push(`accounts.SchemeGroup in (${quotedSchemeGroup})`);
        }
        if (pandlGroupArray) {
            const quotedPandlGroup = pandlGroupArray
                .map((group) => `'${group.trim()}'`)
                .join(',');
            conditions.push(`accounts.PAndLGroup in (${quotedPandlGroup})`);
        }

        // Combine all conditions
        const whereClause =
            conditions.length > 0 ? 'WHERE ' + conditions.join(' AND ') : '';

        let sqlForAccountList = `
        SELECT 
            accounts.id,
            accounts.AccountNumber,
            accounts.ActiveStatus,
            accounts.openingBalanceCr as OpeningBalanceCr,
            accounts.openingBalanceDr as OpeningBalanceDr,
            COALESCE(SUM(transaction_row.amountCr), 0) AS totalAmountCr,
            COALESCE(SUM(transaction_row.amountDr), 0) AS totalAmountDr,
            ABS(COALESCE(SUM(transaction_row.amountCr), 0) + accounts.openingBalanceCr - COALESCE(SUM(transaction_row.amountDr), 0) + accounts.openingBalanceDr) AS finalBalance
        FROM 
            accounts
        LEFT JOIN 
            transaction_row ON accounts.id = transaction_row.account_id
            AND transaction_row.created_at >= '${fromDate}'
            AND transaction_row.created_at <= '${toDate} 23:59:59'
            ${whereClause}
            GROUP BY 
            accounts.id,
            accounts.AccountNumber,
            accounts.ActiveStatus
            HAVING 
            ABS(COALESCE(SUM(transaction_row.amountCr), 0) + MAX(accounts.openingBalanceCr) - COALESCE(SUM(transaction_row.amountDr), 0) + MAX(accounts.openingBalanceDr)) != 0    
            `;

        // Query for counting total rows
        const sqlForTotalCount = `
            WITH filtered_accounts AS (
                SELECT 
                accounts.id,
                accounts.openingBalanceCr,
                accounts.openingBalanceDr,
                COALESCE(SUM(transaction_row.amountCr), 0) as total_cr,
                COALESCE(SUM(transaction_row.amountDr), 0) as total_dr
                FROM 
                accounts
                LEFT JOIN 
                transaction_row ON accounts.id = transaction_row.account_id
                AND transaction_row.created_at >= '${fromDate}'
                AND transaction_row.created_at <= '${toDate} 23:59:59'
            ${whereClause}
            GROUP BY 
                accounts.id
            HAVING 
                ABS(COALESCE(SUM(transaction_row.amountCr), 0) + openingBalanceCr - COALESCE(SUM(transaction_row.amountDr), 0) + openingBalanceDr) != 0
        )
        SELECT COUNT(*) as totalCount FROM filtered_accounts;
    `;

        // Implementing sorting
        if (sortBy) {
            sqlForAccountList += ` ORDER BY ${sortBy} ${
                sortByDescending ? 'DESC' : 'ASC'
            }`;
        }
        console.log('limit ', limit);
        console.log('offset ', offset);
        // Implementing pagination
        if (limit !== undefined && offset !== undefined) {
            sqlForAccountList += ` LIMIT ${limit} OFFSET ${offset}`;
        }

        // Execute queries
        const [totalCountResult, SchemeGroupResult] = await Promise.all([
            this.sequelize.query(sqlForTotalCount, { type: QueryTypes.SELECT }),
            this.sequelize.query(sqlForAccountList, {
                type: QueryTypes.SELECT,
            }),
        ]);
        console.log('totalCountResult', totalCountResult);
        return {
            rows: SchemeGroupResult,
            count: (totalCountResult[0] as any).totalCount,
        };
    }
}
