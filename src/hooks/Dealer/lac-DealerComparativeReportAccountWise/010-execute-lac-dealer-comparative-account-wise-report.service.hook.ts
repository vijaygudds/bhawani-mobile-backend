import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACDealerComparativeAccountWiseReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const dealer_id = previousData.fetchOptions['dealer_id'];

        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });

        console.log('loan type', account_type);

        let filedType = [];
        if (account_type === 'All') {
            filedType = loanAccountTypes.flatMap((config) => {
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
            console.log('All', filedType);
        } else if (typeof account_type === 'string') {
            filedType = [account_type];
            console.log('string', filedType);
        }

        const conditions = [];

        if (ActiveStatus) {
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
        }
        if (dealer_id) {
            conditions.push(`a.dealer_id = ${dealer_id}`);
        }
        if (branch_id) {
            conditions.push(`agentsb.branch_id = ${branch_id}`);
        }

        if (from_date && to_date) {
            conditions.push(
                `a.created_at BETWEEN '${from_date}' AND '${to_date}'`,
            );
        }

        if (filedType && filedType.length > 0) {
            conditions.push(`a.account_type IN ('${filedType.join("','")}')`);
        }

        const accountConditions =
            conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        // const fields = filedType
        //     .map(
        //         (acc_type) => `
        //     COUNT(DISTINCT CASE WHEN a.account_type = '${acc_type}' THEN a.id ELSE NULL END) AS accounts_count,
        //     SUM(CASE WHEN a.account_type = '${acc_type}' THEN a.Amount ELSE 0 END) AS total_amount
        // `,
        //     )
        //     .join(', ');

        // const havingConditions = filedType
        //     .map((acc_type) => `${acc_type}_accounts_count > 0`)
        //     .join(' OR ');

        // const sql = `
        //     SELECT
        //         d.name AS Dealer,
        //         ${fields}
        //     FROM
        //         dealers AS d
        //     LEFT JOIN accounts AS a ON d.id = a.dealer_id
        //     ${accountConditions}
        //     GROUP BY
        //         d.id
        //     HAVING
        //         ${havingConditions}
        // `;
        const sql = `
            SELECT
                d.id,
                d.name AS Dealer,
                COUNT(DISTINCT a.id) AS accounts_count,
                SUM(a.Amount) AS total_amount
            FROM
                dealers AS d
            LEFT JOIN accounts AS a ON d.id = a.dealer_id
            ${accountConditions}
            GROUP BY
                d.id
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        const sumSql = `
                SELECT
                count(a.id) AS accountTotalCount, 
                SUM(a.Amount) AS SumTotalAmount 
                FROM
                dealers AS d
            LEFT JOIN accounts AS a ON d.id = a.dealer_id
            ${accountConditions}
                `;

        const sumData = await this.sequelize.query(sumSql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
            sumRows: sumData[0],
        };
    }
}
