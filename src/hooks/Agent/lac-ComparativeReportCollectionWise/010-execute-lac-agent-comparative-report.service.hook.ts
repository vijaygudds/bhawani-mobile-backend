import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class LACAgentComparativeReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData', previousData.fetchOptions);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const report_type = previousData.fetchOptions['report_type'];
        const account_type = previousData.fetchOptions['account_type'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const agent_id = previousData.fetchOptions['agent_id'];
        console.log('Agent collection', previousData.fetchOptions);
        // throw new Error('aegnt collection not found');
        if (report_type === 'collection') {
            // let accountTransactionType: { [key: string]: number };
            let accountTransactionType: { [key: string]: number[] };

            if (account_type === 'All') {
                accountTransactionType = {
                    Recurring: [10, 99],
                    DDS: [20, 99],
                };
            } else if (account_type === 'Recurring') {
                accountTransactionType = {
                    Recurring: [10, 99],
                };
            } else if (account_type === 'DDS') {
                accountTransactionType = {
                    DDS: [20, 99],
                };
            }
            const accountConditions = `
                ${agent_id ? `AND a.agent_id = ${agent_id}` : ''}
                ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}
                ${
                    ActiveStatus !== 'All'
                        ? `AND a.ActiveStatus = '${ActiveStatus}'`
                        : ''
                }
                ${
                    account_type !== 'All'
                        ? `AND a.account_type = '${account_type}'`
                        : ''
                }
            `;

            // const sql = `
            //     SELECT
            //         ag.code_no,
            //         ag.AccountNumber,
            //         SUM(CASE WHEN tr.transaction_type_id = ${accountTransactionType.RD} THEN tr.amountCr ELSE 0 END) AS RD_amount_compared,
            //         COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${accountTransactionType.RD} THEN a.id ELSE NULL END) AS RD_accounts_count,
            //         SUM(CASE WHEN tr.transaction_type_id = ${accountTransactionType.DDS} THEN tr.amountCr ELSE 0 END) AS DDS_amount_compared,
            //         COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${accountTransactionType.DDS} THEN a.id ELSE NULL END) AS DDS_accounts_count
            //     FROM
            //         agents AS ag
            //     LEFT JOIN accounts a ON ag.id = a.agent_id
            //     LEFT JOIN transactions at ON a.id = at.reference_id
            //     LEFT JOIN transaction_row tr ON at.id = tr.transaction_id
            //     WHERE
            //         tr.created_at BETWEEN '${from_date}' AND '${to_date}'
            //         ${accountConditions}
            //     GROUP BY
            //         ag.id
            //     HAVING
            //         RD_accounts_count > 0 OR DDS_accounts_count > 0
            // `;
            const fields = Object.entries(accountTransactionType)
                .map(
                    ([key, tr_types]) => `
                    COUNT(DISTINCT CASE WHEN a.account_type = '${key}' AND tr.transaction_type_id IN (${tr_types.join(
                        ', ',
                    )}) THEN a.id END) AS ${key}_accounts_count,
                    SUM(CASE WHEN a.account_type = '${key}' AND tr.transaction_type_id IN (${tr_types.join(
                        ', ',
                    )}) THEN tr.amountCr ELSE 0 END) AS ${key}_amount
                `,
                )
                .join(', ');

            const havingConditions = Object.keys(accountTransactionType)
                .map((key) => `${key}_accounts_count > 0`)
                .join(' OR ');

            const sql = `
                WITH agent_data AS (
                    SELECT 
                        ag.id,
                        ag.code_no,
                        ag.AccountNumber,
                        m.name AS member_name,
                        m.PhoneNos AS phone_no,
                        ${fields}
                    FROM 
                        agents AS ag
                    LEFT JOIN accounts a ON ag.id = a.agent_id
                    LEFT JOIN members m ON ag.member_id = m.id
                   -- LEFT JOIN transactions at ON a.id = at.reference_id
                    LEFT JOIN transaction_row tr ON a.id = tr.account_id
                    WHERE 
                        tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                        ${accountConditions}
                    GROUP BY 
                        ag.id
                    HAVING
                        ${havingConditions}
                )
                SELECT * FROM agent_data
                UNION ALL
                SELECT 
                    NULL as id,
                    NULL as code_no,
                    NULL as AccountNumber,
                    NULL as member_name,
                    NULL as phone_no,
                    ${Object.keys(accountTransactionType)
                        .map(
                            (key) => `
                        SUM(${key}_accounts_count) as ${key}_accounts_count,
                        SUM(${key}_amount) as ${key}_amount
                    `,
                        )
                        .join(',')}
                FROM agent_data;
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: {
                    from_date,
                    to_date,
                    agent_id,
                    branch_id,
                    ActiveStatus,
                },
            });

            // Separate the total row from the main data
            const totalRow = data.pop();

            return {
                count: data.length,
                rows: data,
                total: totalRow,
            };

            //     const data = await this.sequelize.query(sql, {
            //         type: QueryTypes.SELECT,
            //     });

            //     return {
            //         count: data.length,
            //         rows: data,
            //     };
        }
        return previousData;
    }
}
