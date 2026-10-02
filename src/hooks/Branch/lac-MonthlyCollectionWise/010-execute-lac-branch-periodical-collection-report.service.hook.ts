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
export class LACBranchMonthlyCollectionReport extends BaseHook {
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
        const accountType = previousData.fetchOptions['account_type'];
        let productType = previousData.fetchOptions['product'];
        const branch_id = previousData.fetchOptions['branch_id'];

        // Retrieve loan account types from the configuration
        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });

        console.log('loanAccountTypes', loanAccountTypes);

        // If productType is 'All', replace it with the respective account types
        if (accountType === 'Loan' && productType === 'All') {
            productType = loanAccountTypes.flatMap((config) => {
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
        } else if (accountType === 'Deposit' && productType === 'All') {
            productType = ['Recurring', 'DDS'];
        } else if (typeof productType === 'string') {
            productType = [productType];
        } else {
            productType = [];
        }

        console.log('accountTypes', productType);
        const conditions = [];

        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        // Generate month/year combinations from from_date to to_date
        const fromDate = new Date(from_date);
        const toDate = new Date(to_date);
        const months = [];

        // Adjust the date condition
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
            const month = startDate.getMonth() + 1; // getMonth() is zero-based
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

        // Generate SQL fields dynamically for each month/year combination and product type
        const monthFields = months
            .map(({ month, year, formatted }) =>
                productType
                    .map(
                        (type) => `
                SUM(CASE WHEN a.account_type = '${type}' AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_amount_${formatted},
                COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN a.id ELSE NULL END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_account_count_${formatted}
            `,
                    )
                    .join(', '),
            )
            .filter(Boolean) // Remove any falsy fields like empty strings
            .join(', ');

        const sql = `
            SELECT 
                b.id AS branch_id,
                b.name AS branch_name,
                ${monthFields}
            FROM 
                branches AS b
            JOIN accounts a ON b.id = a.branch_id
            JOIN transaction_row tr ON a.id = tr.account_id
            WHERE 
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                ${accountConditions}
                AND tr.transaction_type_id IN (10, 20, 18, 52, 55, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,92,94,99)
            GROUP BY 
                b.id, b.name
            ORDER BY 
                b.id
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });
        // Generate total fields dynamically based on the monthFields
        const totalFields = months
            .map(({ formatted }) =>
                productType
                    .map(
                        (type) => `
                SUM(COALESCE(CAST(${type.replace(
                    /\s+/g,
                    '_',
                )}_amount_${formatted} AS DECIMAL(15,2)), 0)) AS total_${type.replace(
                    /\s+/g,
                    '_',
                )}_amount_${formatted},
                SUM(COALESCE(CAST(${type.replace(
                    /\s+/g,
                    '_',
                )}_account_count_${formatted} AS SIGNED), 0)) AS total_${type.replace(
                    /\s+/g,
                    '_',
                )}_account_count_${formatted}
            `,
                    )
                    .join(', '),
            )
            .filter(Boolean)
            .join(', ');

        const sumSql = `
            SELECT 
                ${totalFields}
            FROM (
                ${sql}
            ) AS subquery;
        `;

        const totals = await this.sequelize.query(sumSql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
            totals: totals[0], // return the calculated sums
        };
    }
}
