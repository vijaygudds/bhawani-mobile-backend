import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class LACAgentComparativeAccountWiseReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        let account_type = previousData.fetchOptions['account_type']; // Ensure this parameter is passed
        const agent_id = previousData.fetchOptions['agent_id'];

        // Define default account types
        const defaultAccountTypes = ['Recurring', 'DDS', 'FD', 'MIS'];

        // If account_type is not provided or is empty, use default account types
        if (
            !account_type ||
            (Array.isArray(account_type) && account_type.length === 0)
        ) {
            account_type = defaultAccountTypes;
        } else if (typeof account_type === 'string') {
            // Convert string to array with a single element
            account_type = [account_type];
        }

        let account_type_condition = '';

        if (account_type && account_type.length > 0) {
            account_type_condition = `AND a.account_type IN ('${account_type.join(
                "','",
            )}')`;
        }
        const accountConditions = `
    ${agent_id ? `AND a.agent_id = ${agent_id}` : ''}
    ${
        from_date && to_date
            ? `AND a.created_at BETWEEN '${from_date}' AND '${to_date}'`
            : ''
    }
    ${account_type_condition}
`;
        // const accountConditions = `
        //     ${agent_id ? `AND a.agent_id = ${agent_id}` : ''}
        //     AND a.created_at BETWEEN '${from_date}' AND '${to_date}'
        //     ${account_type_condition}
        // `;

        const fields = account_type
            .map(
                (acc_type) => `
            SUM(CASE WHEN a.account_type = '${acc_type}' THEN a.Amount ELSE 0 END) AS ${acc_type}_amount_compared,
            COUNT(DISTINCT CASE WHEN a.account_type = '${acc_type}' THEN a.id ELSE NULL END) AS ${acc_type}_accounts_count
        `,
            )
            .join(', ');

        const havingConditions = account_type
            .map((acc_type) => `${acc_type}_accounts_count > 0`)
            .join(' OR ');

        const sql = `
            SELECT
                ag.code_no,
                ag.AccountNumber,
                ${fields}
            FROM
                agents AS ag
            LEFT JOIN accounts AS a ON ag.id = a.agent_id
            WHERE
                ${accountConditions}
            GROUP BY
                ag.id
            HAVING
                ${havingConditions}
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
