import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACBranchPeriodicalReportCollectionWise extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData', previousData.fetchOptions);

        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        const accountType = previousData.fetchOptions['account_type'];
        const new_renew = previousData.fetchOptions['new_renew'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        // const agent_id = previousData.fetchOptions['agent_id'];
        const member_id = previousData.fetchOptions['member_id'];
        // const dealer_id = previousData.fetchOptions['dealer_id'];
        // throw new Error('aegnt Periodical collection Report');
        // let accountTransactionType: { [key: string]: number };
        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });
        console.log('loanAccountTypes', loanAccountTypes);

        // Extract only the value from the config_value field
        const accountTypes = loanAccountTypes.flatMap((config) => {
            if (Array.isArray(config.config_value)) {
                return config.config_value.map(
                    (item: { value: string }) => item.value,
                );
            } else {
                console.error(
                    'config_value is not an array',
                    config.config_value,
                );
                return [];
            }
        });

        console.log('accountTypes', accountTypes);
        console.log('loanAccountTypes', loanAccountTypes);
        const accountTransactionType = {
            RD: 10,
            DDS: 20,
        };
        // const accountTransactionType = {
        //     RD: 10,
        //     DDS: 20,
        // };
        const conditions = [];

        if (new_renew !== 'All') {
            conditions.push(`a.new_or_renew = ${new_renew}`);
        }
        if (ActiveStatus !== 'All') {
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
        }
        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }
        // if (from_date && to_date) {
        //     conditions.push(
        //         `a.created_at BETWEEN '${from_date}' AND '${to_date} +  23:59:59' `,
        //     );
        // }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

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
        // Dynamically generate SQL fields and having conditions based on accountTypes
        let fields = '';
        if (accountType === 'Loan') {
            fields = accountTypes
                .map(
                    (type) => `
                        SUM(CASE WHEN a.account_type = '${type}' THEN tr.amountDr ELSE 0 END) AS ${type.replace(
                            /\s+/g,
                            '_',
                        )}_amount,
                        COUNT(DISTINCT CASE WHEN a.account_type = '${type}' THEN a.id ELSE NULL END) AS ${type.replace(
                            /\s+/g,
                            '_',
                        )}_accounts_count
                    `,
                )
                .join(', ');
        } else {
            fields = Object.entries(accountTransactionType)
                .map(
                    ([key, tr_type]) => `
                SUM(CASE WHEN tr.transaction_type_id = ${tr_type} AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN tr.amountCr ELSE 0 END) AS ${key}_amount,
                COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${tr_type} AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN a.id ELSE NULL END) AS ${key}_accounts_count
            `,
                )
                .join(', ');
        }

        // const fields = Object.entries(accountTransactionType)
        //     .map(
        //         ([key, tr_type]) => `
        //             SUM(CASE WHEN tr.transaction_type_id = ${tr_type} THEN tr.amountCr ELSE 0 END) AS ${key}_amount,
        //             COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${tr_type} THEN a.id ELSE NULL END) AS ${key}_accounts_count
        //         `,
        //     )
        //     .join(', ');

        // const havingConditions = Object.keys(accountTransactionType)
        //     .map((key) => `${key}_accounts_count > 0`)
        //     .join(' OR ');

        // const havingConditions = accountType
        //     .map((type) => {
        //         return `${type.replace(/\s+/g, '_')}_accounts_count > 0`;
        //     })
        //     .join(' OR ');

        const sql = `
            SELECT 
                b.id As branch_id,
                a.member_id As member_id,
                b.name,
                ${fields}
            FROM 
                branches AS b
            LEFT JOIN accounts a ON b.id = a.branch_id
            LEFT JOIN transactions t ON a.id = t.reference_id
            LEFT JOIN transaction_row tr ON t.id = tr.transaction_id
            WHERE 
                tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' 
                AND tr.transaction_type_id IN (10, 20, 18, 52,55, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87)
                ${accountConditions}
            GROUP BY 
                b.id
                `;
        // HAVING
        //     ${havingConditions}

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        // Aggregate totals for each account_type across all rows
        let totalSumRows;
        if (accountType === 'Loan') {
            totalSumRows = accountTypes.reduce((totals, type) => {
                const typeKey = type.replace(/\s+/g, '_');
                totals[`${typeKey}_total_amount`] = data.reduce(
                    (sum, row) => sum + (row[`${typeKey}_amount`] || 0),
                    0,
                );
                totals[`${typeKey}_total_count`] = data.reduce(
                    (sum, row) => sum + (row[`${typeKey}_accounts_count`] || 0),
                    0,
                );
                return totals;
            }, {});
        } else {
            // Aggregate totals for each accountTransactionType
            totalSumRows = Object.entries(accountTransactionType).reduce(
                (totals, [key, tr_type]) => {
                    totals[`${key}_total_amount`] = data.reduce(
                        (sum, row) => sum + (row[`${key}_amount`] || 0),
                        0,
                    );
                    totals[`${key}_total_count`] = data.reduce(
                        (sum, row) => sum + (row[`${key}_accounts_count`] || 0),
                        0,
                    );
                    return totals;
                },
                {},
            );
        }

        return {
            count: data.length,
            rows: data,
            totalSumRows,
        };

        return {
            count: data.length,
            rows: data,
        };
        return previousData;
    }
}
