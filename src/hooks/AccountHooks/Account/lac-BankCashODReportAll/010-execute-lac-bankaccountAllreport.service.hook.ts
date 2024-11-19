import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';

@Injectable()
export class LACBankAccountAndODAndCashReportAddSums extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        let groups = previousData.fetchOptions['group'];
        if (!Array.isArray(groups)) {
            groups = [groups];
        }

        const fromDate = previousData.user.workingDate.toString() + ' 23:59:59';
        const toDate = previousData.user.workingDate.addDays(1).toString();
        const branch_id =
            previousData.user.branch_id === 1
                ? undefined
                : previousData.user.branch_id;

        const sql: string = `
    WITH FilteredAccountsAndTransactions AS (
        SELECT
            a.id,
            a.Group,
            a.bank_account_limit,
            a.OpeningBalanceCr,
            a.OpeningBalanceDr,
            COALESCE(SUM(CASE WHEN tr.created_at <= '${fromDate}' THEN tr.amountCr ELSE 0 END), 0) AS SumCrTillFromDate,
            COALESCE(SUM(CASE WHEN tr.created_at <= '${fromDate}' THEN tr.amountDr ELSE 0 END), 0) AS SumDrTillFromDate
        FROM
            accounts a
        LEFT JOIN transaction_row tr ON a.id = tr.account_id
        WHERE
            a.Group IN (${groups.map((group) => `'${group}'`).join(', ')})
            AND a.ActiveStatus = true
            ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}
        GROUP BY
            a.id
    )
    SELECT
        \`Group\`,
        SUM(bank_account_limit) AS TotalBankAccountLimit,
        SUM(OpeningBalanceCr) AS OpeningBalanceCr,
        SUM(OpeningBalanceDr) AS OpeningBalanceDr,
        SUM(SumCrTillFromDate) AS SumCrTillFromDate,
        SUM(SumDrTillFromDate) AS SumDrTillFromDate
    FROM
        FilteredAccountsAndTransactions
    GROUP BY
        \`Group\`
`;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
        };
    }
}

// interface SumData {
//     id: number;
//     OpeningBalanceCrWithTransactions: number;
//     OpeningBalanceDrWithTransactions: number;
//     TotalAmountCrOnDate: number;
//     TotalAmountDrOnDate: number;
// }
