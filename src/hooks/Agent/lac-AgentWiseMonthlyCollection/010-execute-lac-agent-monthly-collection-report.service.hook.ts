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
export class LACAgentMonthlyCollectionReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            console.log('previousData', previousData.fetchOptions);

            const from_date = new MyDate(previousData.fetchOptions['from_date'])
                .firstDateOfMonth()
                .toString();
            const to_date =
                new MyDate(previousData.fetchOptions['to_date'])
                    .lastDateOfMonth()
                    .toString() + ' 23:59:59';
            const account_type = previousData.fetchOptions['account_type'];
            let productType = previousData.fetchOptions['product'];
            const agent_id = previousData.fetchOptions['agent_id'];

            // Retrieve loan account types from the configuration
            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

            let filedType = [];
            if (account_type === 'Loan') {
                if (productType === 'All') {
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
                } else if (typeof productType === 'string') {
                    filedType = [productType];
                    console.log('string', filedType);
                }
            } else {
                if (account_type === 'Deposit' && productType === 'All') {
                    console.log('Deposit', productType);
                    productType = ['Recurring', 'DDS'];
                } else if (typeof productType === 'string') {
                    productType = [productType];
                }
            }

            console.log('filedType', filedType);
            console.log('productType', productType);

            const conditions = [];

            if (agent_id) {
                conditions.push(`a.agent_id = ${agent_id}`);
            }

            if (filedType && filedType.length > 0) {
                conditions.push(
                    `a.account_type IN ('${filedType.join("','")}')`,
                );
            }

            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            const emiTransactiontype = 18;
            const penaltyTransactiontype = 52;
            const gstTransactiontype = [
                66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,
            ];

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

            let monthFields = '';
            let havingConditions = '';
            if (account_type === 'Loan') {
                monthFields = months
                    .map(({ month, year, formatted }) =>
                        filedType
                            .map(
                                (type) => `
                                COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN a.id ELSE NULL END) AS ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_AccountCount_${formatted},
                                SUM(CASE WHEN a.account_type = '${type}' AND tr.transaction_type_id = ${emiTransactiontype} AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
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

                havingConditions = months
                    .map(({ month, year, formatted }) =>
                        filedType
                            .map(
                                (type) => `
                                ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_EmiAmount_${formatted} > 0 OR
                                ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_PenaltyAmount_${formatted} > 0 OR
                                ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_GSTAmount_${formatted} > 0 OR
                                ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_total_amount_${formatted} > 0
                `,
                            )
                            .join(' OR '),
                    )
                    .join(' OR ');
            } else if (account_type === 'Deposit') {
                monthFields = months
                    .map(({ month, year, formatted }) =>
                        productType
                            .map(
                                (type) => `
                                COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${
                                    type === 'Recurring' ? 10 : 20
                                } AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN a.id ELSE NULL END) AS ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_Accounts_${formatted},
                                SUM(CASE WHEN tr.transaction_type_id = ${
                                    type === 'Recurring' ? 10 : 20
                                } AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_Amount_${formatted}
            `,
                            )
                            .join(', '),
                    )
                    .join(', ');

                havingConditions = months
                    .map(({ month, year, formatted }) =>
                        productType
                            .map(
                                (type) => `
                                ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_Accounts_${formatted} > 0 OR
                                ${type.replace(
                                    /\s+/g,
                                    '_',
                                )}_Amount_${formatted} > 0
                `,
                            )
                            .join(' OR '),
                    )
                    .join(' OR ');
            }

            const sql = `
            SELECT 
                MAX(b.name) AS branch,
                CONCAT('BCCS-', ag.code_no, ' : ', m.name, ' [ ', IFNULL(m.FatherName,''), ' ]') AS member,
                ag.id,
                ${monthFields}
            FROM 
                agents AS ag
            JOIN 
                accounts a ON ag.id = a.agent_id
            JOIN 
                accounts ag_saving ON ag_saving.id = ag.account_id
            JOIN 
                members m ON m.id = ag.member_id
            JOIN 
                branches b ON b.id = ag_saving.branch_id
            -- JOIN 
            --     transactions t ON a.id = t.reference_id
            JOIN 
                transaction_row tr ON a.id = tr.account_id
            WHERE 
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                AND tr.amountCr > 0
                ${accountConditions}
            GROUP BY 
                ag.id
            HAVING
                ${havingConditions}
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            // Generate total fields dynamically based on the account type
            let totalFields = '';
            if (account_type === 'Loan') {
                totalFields = months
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
                            SUM(COALESCE(${type.replace(
                                /\s+/g,
                                '_',
                            )}_EmiAmount_${formatted}, 0)) AS total_${type.replace(
                                /\s+/g,
                                '_',
                            )}_EmiAmount_${formatted},
                            SUM(COALESCE(${type.replace(
                                /\s+/g,
                                '_',
                            )}_PenaltyAmount_${formatted}, 0)) AS total_${type.replace(
                                /\s+/g,
                                '_',
                            )}_PenaltyAmount_${formatted},
                            SUM(COALESCE(${type.replace(
                                /\s+/g,
                                '_',
                            )}_GSTAmount_${formatted}, 0)) AS total_${type.replace(
                                /\s+/g,
                                '_',
                            )}_GSTAmount_${formatted},
                            SUM(COALESCE(${type.replace(
                                /\s+/g,
                                '_',
                            )}_total_amount_${formatted}, 0)) AS total_${type.replace(
                                /\s+/g,
                                '_',
                            )}_total_amount_${formatted}
                        `,
                            )
                            .join(', '),
                    )
                    .join(', ');
            } else if (account_type === 'Deposit') {
                totalFields = months
                    .map(({ formatted }) =>
                        productType
                            .map(
                                (type) => `
                            SUM(COALESCE(${type.replace(
                                /\s+/g,
                                '_',
                            )}_Accounts_${formatted}, 0)) AS total_${type.replace(
                                /\s+/g,
                                '_',
                            )}_Accounts_${formatted},
                            SUM(COALESCE(${type.replace(
                                /\s+/g,
                                '_',
                            )}_Amount_${formatted}, 0)) AS total_${type.replace(
                                /\s+/g,
                                '_',
                            )}_Amount_${formatted}
                        `,
                            )
                            .join(', '),
                    )
                    .join(', ');
            }

            const sumSql = `
            SELECT 
                ${totalFields}
            FROM (
                ${sql}
            ) AS subquery
        `;

            const totals = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
            });

            return {
                count: data.length,
                rows: data,
                totals: totals[0], // return the calculated sums
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
