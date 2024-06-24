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
        const branch_id = previousData.fetchOptions['branch_id'];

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

        const conditions = [];

        if (agent_id) {
            conditions.push(`a.agent_id = ${agent_id}`);
        }
        if (branch_id) {
            conditions.push(`agentsb.branch_id = ${branch_id}`);
        }

        if (from_date && to_date) {
            conditions.push(
                `a.created_at BETWEEN '${from_date}' AND '${to_date}'`,
            );
        }

        if (account_type && account_type.length > 0) {
            conditions.push(
                `a.account_type IN ('${account_type.join("','")}')`,
            );
        }

        const accountConditions =
            conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const fields = account_type
            .map(
                (acc_type) => `
            SUM(CASE WHEN a.account_type = '${acc_type}' THEN a.Amount ELSE 0 END) AS ${acc_type}_amount,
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
                m.name AS member_name,
                    m.PhoneNos AS phone_no,
                ${fields}
            FROM
                agents AS ag
            LEFT JOIN accounts AS a ON ag.id = a.agent_id
            LEFT JOIN members m ON ag.member_id = m.id
            LEFT JOIN accounts As agentsb ON ag.account_id = agentsb.id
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
