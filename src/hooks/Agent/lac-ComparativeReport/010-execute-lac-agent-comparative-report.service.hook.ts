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
        const to_date = previousData.fetchOptions['to_date'];
        const report_type = previousData.fetchOptions['report_type'];
        const account_type = previousData.fetchOptions['account_type'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const agent_id = previousData.fetchOptions['agent_id'];

        if (report_type === 'collection') {
            const accountTransactionType = {
                RD: 10,
                DDS: 20,
            };

            const fields = [];
            const remove_zero_condition = [];

            for (const [key, tr_type] of Object.entries(
                accountTransactionType,
            )) {
                const amountCompared = `
                    (
                        SELECT SUM(amountCr)
                        FROM transaction_row tr
                        INNER JOIN transactions at ON at.id = tr.transaction_id
                        INNER JOIN accounts a ON a.id = at.reference_id
                        WHERE tr.transaction_type_id = '${tr_type}'
                        ${
                            agent_id
                                ? `AND a.agent_id = ${agent_id}`
                                : 'AND a.agent_id = ag.id'
                        }
                        ${
                            ActiveStatus
                                ? `AND a.ActiveStatus = '${ActiveStatus}'`
                                : ''
                        }
                        ${
                            account_type
                                ? `AND a.account_type = '${account_type}'`
                                : ''
                        }
                        AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    )
                `;

                const accountsCount = `
                    (
                        SELECT COUNT(DISTINCT a.id)
                        FROM transaction_row atr
                        INNER JOIN transactions at ON at.id = atr.transaction_id
                        INNER JOIN accounts a ON a.id = at.reference_id
                        WHERE atr.transaction_type_id = '${tr_type}'
                        ${
                            agent_id
                                ? `AND a.agent_id = ${agent_id}`
                                : 'AND a.agent_id = ag.id'
                        }
                        ${
                            ActiveStatus
                                ? `AND a.ActiveStatus = '${ActiveStatus}'`
                                : ''
                        }
                        ${
                            account_type
                                ? `AND a.account_type = '${account_type}'`
                                : ''
                        }
                        AND atr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    )
                `;

                fields.push([amountCompared, `${key}_amount_compared`]);
                fields.push([accountsCount, `${key}_accounts_count`]);
                remove_zero_condition.push(`(${accountsCount}) > 0`);
            }

            const sql = `
                SELECT 
                ag.code_no,
                    ag.AccountNumber,
                    ${fields
                        .map(([expr, alias]) => `${expr} AS ${alias}`)
                        .join(',\n')}
                FROM 
                    agents AS ag
                WHERE 
                    ${agent_id ? `ag.id = ${agent_id}` : `1=1`}
                GROUP BY 
                    ag.id
                HAVING
                    ${remove_zero_condition.join(' OR ')}
            `;
            // ${remove_zero_condition.join(' AND ')}

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            return {
                count: data.length,
                rows: data,
            };
        }
    }
}
