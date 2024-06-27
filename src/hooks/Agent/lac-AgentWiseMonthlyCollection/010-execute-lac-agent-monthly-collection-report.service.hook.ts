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
            const productType = previousData.fetchOptions['product'];
            const agent_id = previousData.fetchOptions['agent_id'];
            console.log('account_type', account_type);
            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });
            let accountTransactionType: { [key: string]: number };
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
                    accountTransactionType = { RD: 10, DDS: 20 };
                } else if (productType === 'Recurring') {
                    accountTransactionType = { RD: 10 };
                } else if (productType === 'DDS') {
                    accountTransactionType = { DDS: 20 };
                } else {
                    throw new Error(`Invalid product type: ${productType}`);
                }
            }

            // Set transaction types based on product type

            console.log('filedType', filedType);
            console.log('prodcut', productType);

            const conditions = [];

            if (filedType && filedType.length > 0) {
                conditions.push(
                    `AND a.account_type IN ('${filedType.join("','")}')`,
                );
            }

            const accountConditions =
                conditions.length > 0 ? `${conditions.join(' AND ')}` : '';

            // const trTypes = Object.values(accountTransactionType).join(',');
            // Generate SQL fields dynamically for each transaction type
            // if (account_type === 'Deposit') {
            // }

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
            let havingConditions = '';
            let monthFields = '';
            if (account_type === 'Loan') {
                monthFields = months
                    .map(({ month, year, formatted }) =>
                        filedType
                            .map(
                                (type) => `
                           -- COUNT(DISTINCT a.id) AS accountCount,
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
            }
            let depositFields = '';
            if (account_type === 'Deposit') {
                depositFields = months
                    .map(({ month, year, formatted }) =>
                        Object.keys(accountTransactionType)
                            .map(
                                (type) => `
                COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${
                    accountTransactionType[type]
                } AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN a.id ELSE NULL END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_Accounts_${formatted},
                SUM(CASE WHEN tr.transaction_type_id = ${
                    accountTransactionType[type]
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
                        Object.keys(accountTransactionType)
                            .map(
                                (type) => `
                            ${type.replace(
                                /\s+/g,
                                '_',
                            )}_Accounts_${formatted} > 0 OR
                            ${type.replace(/\s+/g, '_')}_Amount_${formatted} > 0
                `,
                            )
                            .join(' OR '),
                    )
                    .join(' OR ');
            }

            const sql = `
            SELECT 
                MAX(b.name) AS branch,
                CONCAT('BCCS-', ag.code_no, ' : ', m.name, ' [ ', m.FatherName, ' ]') AS member
                
                ${monthFields ? ', ' + monthFields : ''}
                ${depositFields ? ', ' + depositFields : ''}
            FROM 
                agents AS ag
            LEFT JOIN 
                accounts a ON ag.id = a.agent_id
            LEFT JOIN 
                members m ON m.id = ag.member_id
            LEFT JOIN 
                branches b ON b.id = a.branch_id
            LEFT JOIN 
                transactions t ON a.id = t.reference_id
            LEFT JOIN 
                transaction_row tr ON t.id = tr.transaction_id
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
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
