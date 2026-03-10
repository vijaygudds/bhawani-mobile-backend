import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACDealerMonthlyCollectionReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData', previousData.fetchOptions);
        const from_date = new MyDate(previousData.fetchOptions['from_date'])
            .firstDateOfMonth()
            .toString();
        const to_date =
            new MyDate(previousData.fetchOptions['to_date'])
                .lastDateOfMonth()
                .toString() + ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        const product = previousData.fetchOptions['product'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const dealer_id = previousData.fetchOptions['dealer_id'];

        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });

        console.log('loan type', product);

        let filedType = [];
        if (product === 'All') {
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
        } else if (typeof product === 'string') {
            filedType = [product];
            console.log('string', filedType);
        }
        const conditions = [];
        const filedTypeList = filedType.map((type) => `'${type}'`).join(',');

        if (ActiveStatus) {
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
        }
        if (dealer_id) {
            conditions.push(`a.dealer_id = ${dealer_id}`);
        }
        if (branch_id) {
            conditions.push(`agentsb.branch_id = ${branch_id}`);
        }
        if (filedType && filedType.length > 0) {
            conditions.push(`a.account_type IN (${filedTypeList})`);
        }
        console.log('filedType ', filedType);
        console.log('filedTypeList ', filedTypeList);
        const emiTransactiontype = [18, 55];
        const penaltyTransactiontype = 52;
        const gstTransactiontype = [
            66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87, 94,
            92,
        ];

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        const fromDate = new Date(from_date);
        const toDate = new Date(to_date);
        const months = [];

        const startDate = new Date(
            fromDate.getFullYear(),
            fromDate.getMonth(),
            1,
        );
        const endDate = new Date(
            toDate.getFullYear(),
            toDate.getMonth() + 1,
            0,
        );

        const monthNames = [
            'JAN',
            'FEB',
            'MAR',
            'APR',
            'MAY',
            'JUN',
            'JUL',
            'AUG',
            'SEP',
            'OCT',
            'NOV',
            'DEC',
        ];

        while (startDate <= endDate) {
            const month = startDate.getMonth() + 1;
            const year = startDate.getFullYear();
            months.push({
                month,
                year,
                formatted: `${monthNames[month - 1]}_${year
                    .toString()
                    .slice(-2)}`,
            });
            startDate.setMonth(startDate.getMonth() + 1);
        }

        console.log('account_type', filedType);

        const monthFields = months
            .map(({ month, year, formatted }) =>
                filedType
                    .map(
                        (type) => `
                COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN a.id ELSE NULL END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_AccountCount_${formatted},     
                SUM(CASE WHEN a.account_type = '${type}' AND tr.transaction_type_id IN (${emiTransactiontype.join(
                    ',',
                )}) AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_EmiAmount_${formatted},
                SUM(CASE WHEN a.account_type = '${type}' AND tr.transaction_type_id = ${penaltyTransactiontype} AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_PenaltyAmount_${formatted},
                SUM(CASE WHEN a.account_type = '${type}' AND tr.transaction_type_id IN (${gstTransactiontype}) AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_GSTAmount_${formatted},
               SUM(CASE WHEN a.account_type = '${type}' AND tr.transaction_type_id IN (${[
                   emiTransactiontype,
                   penaltyTransactiontype,
                   ...gstTransactiontype,
               ].join(
                   ',',
               )}) AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                   /\s+/g,
                   '_',
               )}_total_amount_${formatted}
            `,
                    )
                    .join(', '),
            )
            .join(', ');

        const sql = `
            SELECT 
                b.name,
                d.id,
                d.name AS Dealer
               -- COUNT(DISTINCT CASE WHEN a.account_type IN (${filedTypeList}) THEN a.id ELSE NULL END) AS AccountCount
                ${monthFields ? ', ' + monthFields : ''}
            FROM 
                dealers AS d
            JOIN accounts a ON d.id = a.dealer_id
             JOIN branches b ON b.id = a.branch_id
            JOIN transaction_row tr ON a.id = tr.account_id
            WHERE 
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                ${accountConditions} 
            GROUP BY 
                d.id
        `;

        console.log('Generated SQL:', sql);

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });
        // Generate total fields dynamically based on the monthFields
        const totalFields = months
            .map(({ formatted }) =>
                filedType
                    .map(
                        (type) => `
                SUM(COALESCE(${type.replace(
                    /\s+/g,
                    '_',
                )}_AccountCount_${formatted}, 0)) AS total_${type.replace(
                    /\s+/g,
                    '_',
                )}_AccountCount_${formatted},        
                SUM(IFNULL(\`${type.replace(
                    /\s+/g,
                    '_',
                )}_EmiAmount_${formatted}\`, 0)) AS \`total_${type.replace(
                    /\s+/g,
                    '_',
                )}_EmiAmount_${formatted}\`,
                SUM(IFNULL(\`${type.replace(
                    /\s+/g,
                    '_',
                )}_PenaltyAmount_${formatted}\`, 0)) AS \`total_${type.replace(
                    /\s+/g,
                    '_',
                )}_PenaltyAmount_${formatted}\`,
                SUM(IFNULL(\`${type.replace(
                    /\s+/g,
                    '_',
                )}_GSTAmount_${formatted}\`, 0)) AS \`total_${type.replace(
                    /\s+/g,
                    '_',
                )}_GSTAmount_${formatted}\`,
                SUM(IFNULL(\`${type.replace(
                    /\s+/g,
                    '_',
                )}_total_amount_${formatted}\`, 0)) AS \`total_${type.replace(
                    /\s+/g,
                    '_',
                )}_total_amount_${formatted}\`
            `,
                    )
                    .join(', '),
            )
            .join(', ');

        const sumSql = `
            SELECT 
               -- SUM(AccountCount) AS total_AccountCount,
                ${totalFields}
            FROM (
                ${sql}
            ) AS subquery
        `;

        console.log('Generated Sum SQL:', sumSql);

        const totals = await this.sequelize.query(sumSql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
            totals: totals[0],
        };

        return {
            count: data.length,
            rows: data,
        };
    }
}
