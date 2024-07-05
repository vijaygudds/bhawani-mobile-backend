import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunProfitLossStatement extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const branch_id = (previousData.fetchOptions.where as any).branch_id;
        const fromDate = (previousData.fetchOptions.where as any).from_date;
        const toDate = (previousData.fetchOptions.where as any).to_date;

        // Build the branch condition dynamically
        const branchCondition = branch_id
            ? `AND tr.branch_id = ${branch_id}`
            : '';
        const accountBranchCondition = branch_id
            ? `AND a.branch_id = ${branch_id}`
            : '';

        const sqlForProfitLoss: string = `
            SELECT
                bs.id,
                bs.name,
                bs.positive_side,
                bs.is_pandl,
                bs.subtract_from,
                bs.order,
                bs.show_sub,
                COALESCE(SUM(tr.totalDr), 0) AS totalDr,
                COALESCE(SUM(tr.totalCr), 0) AS totalCr
            FROM
                accounts a
                LEFT JOIN (
                    SELECT
                        tr.account_id,
                        SUM(tr.amountDr) AS totalDr,
                        SUM(tr.amountCr) AS totalCr
                    FROM
                        transaction_row tr
                    WHERE
                        tr.created_at >= '${fromDate}' AND
                        tr.created_at <= '${toDate} 23:59:59'
                        ${branchCondition}
                    GROUP BY
                        tr.account_id
                ) tr ON a.id = tr.account_id
                JOIN balance_sheet bs ON a.scheme_json->>'$.balance_sheet_id' = bs.id
            WHERE
                bs.is_pandl = 1
                ${accountBranchCondition}
            GROUP BY
                bs.id
            ORDER BY
                bs.order;
        `;

        const profitLossResults = await this.sequelize.query(sqlForProfitLoss, {
            type: QueryTypes.SELECT,
        });

        return profitLossResults;
    }
}
