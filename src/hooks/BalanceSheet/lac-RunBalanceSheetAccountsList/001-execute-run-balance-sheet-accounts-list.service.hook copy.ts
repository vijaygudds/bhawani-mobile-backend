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
        console.log('previousData', previousData);
        throw new Error(`ListRunBalanceSheetAccountsList`);
        const branchId = (previousData.fetchOptions.where as any).branchId;
        const schemeId = previousData.fetchOptions.where['schemeId'];
        const schemeGroupArray = previousData.fetchOptions.where['SchemeGroup'];

        const fromDate = (previousData.fetchOptions.where as any).fromDate;
        const toDate = (previousData.fetchOptions.where as any).toDate;

        const limit = previousData.fetchOptions.limit;
        const offset = previousData.fetchOptions.offset;
        const sortBy = previousData.fetchOptions['sortBy'];
        const sortByDescending = previousData.fetchOptions['sortByDescending'];

        let condition = '';
        if (schemeId) condition = `accounts.scheme_id = ${schemeId}`;
        if (schemeGroupArray) {
            const quotedSchemeGroup = schemeGroupArray
                .map((group) => `'${group.trim()}'`)
                .join(',');
            condition = `accounts.SchemeGroup in (${quotedSchemeGroup})`;
        }

        let sqlForAccountList = `
        SELECT 
            accounts.id,
            accounts.AccountNumber,
            accounts.openingBalanceCr as OpeningBalanceCr,
            accounts.openingBalanceDr as OpeningBalanceDr,
            SUM(transaction_row.amountCr) AS totalAmountCr,
            SUM(transaction_row.amountDr) AS totalAmountDr
        FROM 
            accounts
        LEFT JOIN 
            transaction_row ON accounts.id = transaction_row.account_id
        WHERE 
            transaction_row.created_at <= '${toDate} 23:59:59'
            AND accounts.branch_id = ${branchId}
            AND ${condition}
        GROUP BY 
            accounts.id
    `;

        // Query for counting total rows
        const sqlForTotalCount = `
        SELECT COUNT(DISTINCT accounts.id) as totalCount
        FROM accounts
        LEFT JOIN transaction_row ON accounts.id = transaction_row.account_id
        WHERE transaction_row.created_at <= '${toDate} 23:59:59'
        AND accounts.branch_id = ${branchId}
        AND ${condition};
    `;

        // Execute the query for total count
        const totalCountResult = (await this.sequelize.query(sqlForTotalCount, {
            type: QueryTypes.SELECT,
        })) as any;

        // Extract the total count
        const totalCount = totalCountResult[0].totalCount;

        // Implementing sorting
        if (sortBy) {
            sqlForAccountList += ` ORDER BY ${sortBy} ${
                sortByDescending ? 'DESC' : 'ASC'
            }`;
        }

        // Implementing pagination
        if (limit !== undefined && offset !== undefined) {
            sqlForAccountList += ` LIMIT ${limit} OFFSET ${offset}`;
        }

        const SchemeGroupResult = await this.sequelize.query(
            sqlForAccountList,
            {
                type: QueryTypes.SELECT,
            },
        );
        // throw new Error('Test');

        return {
            rows: SchemeGroupResult,
            count: totalCount,
        };
    }
}
