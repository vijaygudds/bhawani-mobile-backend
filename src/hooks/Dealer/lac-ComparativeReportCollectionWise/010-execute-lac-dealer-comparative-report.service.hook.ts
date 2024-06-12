import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACAgentComparativeReport extends BaseHook {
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
        const report_type = previousData.fetchOptions['report_type'];
        const account_type = previousData.fetchOptions['account_type'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const dealer_id = previousData.fetchOptions['agent_id'];
        console.log('Agent', account_type);
        // throw new Error('aegnt collection not found');
        let accountTransactionType: { [key: string]: number };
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
        const conditions = [];
        let filedType = [];
        if (account_type === 'All') {
            filedType = loanType;
        } else if (typeof account_type === 'string') {
            filedType = [account_type];
        }
        const filedTypeList = filedType.map((type) => `'${type}'`).join(',');
        conditions.push(`a.account_type IN (${filedTypeList})`);
        // if (!account_type) {
        //     accountTransactionType = {
        //         Recurring: 10,
        //         DDS: 20,
        //     };
        // } else if (account_type === 'Recurring') {
        //     accountTransactionType = {
        //         Recurring: 10,
        //     };
        // } else if (account_type === 'DDS') {
        //     accountTransactionType = {
        //         DDS: 20,
        //     };
        // }

        const accountConditions = `
                ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}
                ${dealer_id ? `AND a.dealer_id = ${dealer_id}` : ''}
                ${ActiveStatus ? `AND a.ActiveStatus = '${ActiveStatus}'` : ''}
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
                ([key, tr_type]) => `
                    SUM(CASE WHEN tr.transaction_type_id = ${tr_type} THEN tr.amountCr ELSE 0 END) AS ${key}_amount,
                    COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${tr_type} THEN a.id ELSE NULL END) AS ${key}_accounts_count
                `,
            )
            .join(', ');

        const havingConditions = Object.keys(accountTransactionType)
            .map((key) => `${key}_accounts_count > 0`)
            .join(' OR ');

        const sql = `
                SELECT 
                    ag.code_no,
                    ag.AccountNumber,
                    ${fields}
                FROM 
                    agents AS ag
                LEFT JOIN accounts a ON ag.id = a.agent_id
                LEFT JOIN transactions at ON a.id = at.reference_id
                LEFT JOIN transaction_row tr ON at.id = tr.transaction_id
                WHERE 
                    tr.created_at BETWEEN '${from_date}' AND '${to_date}'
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
        return previousData;
    }
}
