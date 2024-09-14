import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class LACAgentComparativeAccountWiseReport extends BaseHook {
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
        const defaultAccountTypes = ['Recurring', 'DDS', 'FD', 'MIS'];

        // Fetch loan account types from configuration
        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });
        const loanType = loanAccountTypes.flatMap((config) => {
            if (Array.isArray(config.config_value)) {
                return config.config_value.map(
                    (item: { value: string }) => item.value,
                );
            } else {
                console.error(
                    'config_value is not an array:',
                    config.config_value,
                );
                return [];
            }
        });
        console.log('Loan Type', loanType);

        // Handle account_type logic
        if (
            account_type === 'All' ||
            (Array.isArray(account_type) && account_type.length === 0)
        ) {
            // Merge defaultAccountTypes with loanAccountTypes
            account_type = [...defaultAccountTypes, ...loanType];
        } else if (account_type === 'Loan') {
            // Only include loanAccountTypes if account_type is 'Loan'
            account_type = loanType;
            console.log('Account Type firlst', account_type);
            console.log('loanAccountTypes Type', loanAccountTypes);
        } else if (typeof account_type === 'string') {
            // Convert string to array with a single element
            account_type = [account_type];
            console.log('loanAccountTypes String', loanAccountTypes);
        }
        console.log('Account Type', account_type);
        const conditions = [];

        if (agent_id) {
            conditions.push(`a.agent_id = ${agent_id}`);
        }
        if (ActiveStatus !== 'All') {
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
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

        // Always include account_type condition if account_type is provided

        // const accountConditions =
        //     conditions.length > 0 ? `${conditions.join(' AND ')}` : '';
        const accountConditions =
            conditions.length > 0 ? `${conditions.join(' AND ')}` : '';

        const fields = account_type
            .map((acc_type) => {
                if (typeof acc_type === 'object') {
                    const loanTypeFields = acc_type.config_value
                        .map(
                            (item: { value: string }) => `
                            CASE WHEN COUNT(DISTINCT CASE WHEN a.account_type = '${
                                item.value
                            }' THEN a.id ELSE NULL END) > 0 THEN
                                COUNT(DISTINCT CASE WHEN a.account_type = '${
                                    item.value
                                }' THEN a.id ELSE NULL END)
                            END AS ${item.value.replace(
                                /\s+/g,
                                '_',
                            )}_account_count,
                        CASE WHEN SUM(CASE WHEN a.account_type = '${
                            item.value
                        }' THEN a.Amount ELSE 0 END) > 0 THEN
                            SUM(CASE WHEN a.account_type = '${
                                item.value
                            }' THEN a.Amount ELSE 0 END)
                        END AS ${item.value.replace(/\s+/g, '_')}_amount
                    `,
                        )
                        .join(', ');

                    return loanTypeFields;
                } else {
                    return `
                    CASE WHEN COUNT(DISTINCT CASE WHEN a.account_type = '${acc_type}' THEN a.id ELSE NULL END) > 0 THEN
                    COUNT(DISTINCT CASE WHEN a.account_type = '${acc_type}' THEN a.id ELSE NULL END)
                    END AS ${acc_type.replace(/\s+/g, '_')}_account_count,
                    CASE WHEN SUM(CASE WHEN a.account_type = '${acc_type}' THEN a.Amount ELSE 0 END) > 0 THEN
                        SUM(CASE WHEN a.account_type = '${acc_type}' THEN a.Amount ELSE 0 END)
                    END AS ${acc_type.replace(/\s+/g, '_')}_amount
                    `;
                }
            })
            .join(', ');

        const havingConditions = account_type
            .map((acc_type) => {
                if (typeof acc_type === 'object') {
                    return acc_type.config_value
                        .map(
                            (item: { value: string }) =>
                                `${item.value.replace(
                                    /\s+/g,
                                    '_',
                                )}_account_count > 0`,
                        )
                        .join(' OR ');
                } else {
                    return `${acc_type.replace(/\s+/g, '_')}_account_count > 0`;
                }
            })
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
                LEFT JOIN accounts AS a ON ag.id = a.agent_id
                LEFT JOIN members m ON ag.member_id = m.id
                LEFT JOIN accounts As agentsb ON ag.account_id = agentsb.id
                WHERE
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
                'Grand Total' as code_no,
                NULL as AccountNumber,
                'Total Summary' as member_name,
                NULL as phone_no,
                ${account_type
                    .map((acc_type) => {
                        const fieldName =
                            typeof acc_type === 'string'
                                ? acc_type.replace(/\s+/g, '_')
                                : acc_type.config_value
                                      .map((item: { value: string }) =>
                                          item.value.replace(/\s+/g, '_'),
                                      )
                                      .join(',');
                        return `
                            SUM(${fieldName}_account_count) as ${fieldName}_account_count,
                            SUM(${fieldName}_amount) as ${fieldName}_amount
                        `;
                    })
                    .join(',')}
            FROM agent_data;
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        // Separate the total row from the main data
        const totalRow = data.pop();
        // Filter out null or zero values from the result set
        // const filteredData = data.map((row: any) => {
        //     const filteredRow: any = {
        //         code_no: row.code_no,
        //         AccountNumber: row.AccountNumber,
        //         member_name: row.member_name,
        //         phone_no: row.phone_no,
        //     };

        //     account_type.forEach((acc_type) => {
        //         const fieldName = acc_type.replace(/\s+/g, '_');
        //         if (
        //             row[`${fieldName}_amount`] !== null &&
        //             row[`${fieldName}_amount`] !== 0
        //         ) {
        //             filteredRow[`${fieldName}_amount`] =
        //                 row[`${fieldName}_amount`];
        //             filteredRow[`${fieldName}_account_count`] =
        //                 row[`${fieldName}_account_count`];
        //         }
        //     });

        //     return filteredRow;
        // });

        return {
            count: data.length,
            rows: data,
            // rows: filteredData,
            total: totalRow,
        };
    }
}
