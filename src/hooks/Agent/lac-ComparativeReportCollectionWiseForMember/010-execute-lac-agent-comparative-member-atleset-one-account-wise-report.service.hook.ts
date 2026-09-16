import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class LACAgentComparativeForMemberOnlyOneAccountWiseReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        let account_type = previousData.fetchOptions['account_type']; // Ensure this parameter is passed
        const agent_id = previousData.fetchOptions['agent_id'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        console.log('agent account wise', previousData.fetchOptions);
        // Define default account types
        // if (report_type === 'collection') {
        // ✅ Fix comparison operator
        // let accountTransactionType: { [key: string]: number };
        let accountTransactionType: { [key: string]: number[] };
        if (account_type === 'Recurring') {
            accountTransactionType = { Recurring: [10, 99] };
        } else {
            accountTransactionType = { DDS: [20, 99] };
        }

        const accountConditions = `
                ${agent_id ? `AND a.agent_id = ${agent_id}` : ''}
                ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}
                ${
                    ActiveStatus !== 'All'
                        ? `AND a.ActiveStatus = '${ActiveStatus}'`
                        : ''
                }
                ${account_type ? `AND a.account_type = '${account_type}'` : ''}
            `;

        const fields = Object.entries(accountTransactionType)
            .map(
                ([key, tr_type]) => `
                    COUNT(DISTINCT CASE WHEN tr.transaction_type_id IN (${tr_type}) AND tr.account_id = a.id THEN a.id ELSE NULL END) AS ${key}_accounts_count,
                    SUM(CASE WHEN tr.transaction_type_id IN (${tr_type}) AND tr.account_id = a.id THEN tr.amountCr ELSE 0 END) AS ${key}_amount
                `,
            )
            .join(', ');

        const havingConditions = Object.keys(accountTransactionType)
            .map((key) => `${key}_accounts_count > 0`)
            .join(' OR ');

        // const sql = `
        //         WITH agent_data AS (
        //             SELECT
        //                 ag.id,
        //                 ag.code_no,
        //                 ag.AccountNumber,
        //                 m.name AS member_name,
        //                 m.PhoneNos AS phone_no,
        //                 ${fields}
        //             FROM
        //                 agents AS ag
        //             LEFT JOIN accounts a ON ag.id = a.agent_id
        //             LEFT JOIN members m ON ag.member_id = m.id
        //            -- LEFT JOIN transactions at ON a.id = at.reference_id
        //             LEFT JOIN transaction_row tr ON a.id = tr.account_id
        //             WHERE
        //                 tr.created_at BETWEEN '${from_date}' AND '${to_date}'
        //                 ${accountConditions}
        //             GROUP BY
        //                 ag.id
        //             HAVING
        //                 ${havingConditions}
        //         )
        //         SELECT * FROM agent_data
        //         UNION ALL
        //         SELECT
        //             NULL as id,
        //             NULL as code_no,
        //             NULL as AccountNumber,
        //             NULL as member_name,
        //             NULL as phone_no,
        //             ${Object.keys(accountTransactionType)
        //                 .map(
        //                     (key) => `
        //                 SUM(${key}_accounts_count) as ${key}_accounts_count,
        //                 SUM(${key}_amount) as ${key}_amount
        //             `,
        //                 )
        //                 .join(',')}
        //         FROM agent_data;
        //     `;
        const sql = `
            WITH agent_data AS (
                SELECT 
                    ag.id,
                    ag.code_no,
                    ag.AccountNumber,
                    m.name AS member_name,
                    m.PhoneNos AS phone_no,
                    COUNT(DISTINCT CASE 
                        WHEN tr.transaction_type_id IN ( ${
                            Object.values(accountTransactionType)[0]
                        } )
                        THEN a.member_id 
                        ELSE NULL 
                    END) AS ${
                        Object.keys(accountTransactionType)[0]
                    }_member_count,
                    SUM(CASE 
                        WHEN tr.transaction_type_id IN ( ${
                            Object.values(accountTransactionType)[0]
                        } )
                        THEN tr.amountCr 
                        ELSE 0 
                    END) AS ${Object.keys(accountTransactionType)[0]}_amount
                FROM 
                    agents AS ag
                LEFT JOIN accounts a ON ag.id = a.agent_id
                LEFT JOIN members m ON ag.member_id = m.id
                LEFT JOIN transaction_row tr ON a.id = tr.account_id
                WHERE 
                    tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    ${accountConditions}
                GROUP BY 
                    ag.id, ag.code_no, ag.AccountNumber, m.name, m.PhoneNos
                HAVING 
                    ${Object.keys(accountTransactionType)[0]}_member_count > 0
            )
            SELECT * FROM agent_data
            UNION ALL
            SELECT 
                NULL as id,
                NULL as code_no,
                NULL as AccountNumber,
                NULL as member_name,
                NULL as phone_no,
                SUM(${
                    Object.keys(accountTransactionType)[0]
                }_member_count) as ${
                    Object.keys(accountTransactionType)[0]
                }_member_count,
                SUM(${Object.keys(accountTransactionType)[0]}_amount) as ${
                    Object.keys(accountTransactionType)[0]
                }_amount
            FROM agent_data;
            `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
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

        return previousData;
    }
}
