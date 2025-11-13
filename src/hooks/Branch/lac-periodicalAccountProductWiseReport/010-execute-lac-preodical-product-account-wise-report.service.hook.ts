import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACBranchPeriodicalReportAccountProductWise extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData Fetch', previousData.fetchOptions);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        const accountType = previousData.fetchOptions['account_type'];
        let productType = previousData.fetchOptions['product'];
        const new_renew = previousData.fetchOptions['new_renew'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const member_id = previousData.fetchOptions['member_id'];
        // throw new Error('test');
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
            productType = ['Recurring', 'DDS', 'FD', 'MIS', 'Saving', 'SM'];
        } else if (typeof productType === 'string') {
            productType = [productType];
        } else {
            productType = [];
        }

        console.log('accountTypes', productType);
        const conditions = [];

        // if (branch_id) {
        //     conditions.push(`a.branch_id = ${branch_id}`);
        // }

        // const accountConditions =
        //     conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        if (new_renew !== 'All') {
            conditions.push(`a.new_or_renew = '${new_renew}'`);
        }
        if (ActiveStatus !== 'All') {
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
        }
        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }
        // if (member_id) {
        //     conditions.push(`a.member_id = ${member_id}`);
        // }
        if (from_date && to_date) {
            conditions.push(
                `a.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' `,
            );
        }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        let dynamicFields = productType
            .map((type) => {
                if (type === 'FD' || type === 'MIS') {
                    if (new_renew === 'All') {
                        return `
                            SUM(CASE WHEN a.account_type = '${type}' AND a.new_or_renew = 'New' THEN a.Amount ELSE 0 END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_New_amount,
                            COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND a.new_or_renew = 'New' THEN a.id ELSE NULL END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_New_account_count,
                            SUM(CASE WHEN a.account_type = '${type}' AND a.new_or_renew = 'ReNew' THEN a.Amount ELSE 0 END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_ReNew_amount,
                            COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND a.new_or_renew = 'ReNew' THEN a.id ELSE NULL END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_ReNew_account_count,
                            SUM(CASE WHEN a.account_type = '${type}' AND a.new_or_renew = 'Mixed' THEN a.Amount ELSE 0 END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_Mixed_amount,
                            COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND a.new_or_renew = 'Mixed' THEN a.id ELSE NULL END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_Mixed_account_count
                        `;
                    } else {
                        return `
                            SUM(CASE WHEN a.account_type = '${type}' AND a.new_or_renew = '${new_renew}' THEN a.Amount ELSE 0 END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_${new_renew}_amount,
                            COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND a.new_or_renew = '${new_renew}' THEN a.id ELSE NULL END) AS ${type.replace(
                                /\s+/g,
                                '_',
                            )}_${new_renew}_account_count
                        `;
                    }
                } else {
                    return `
                        SUM(CASE WHEN a.account_type = '${type}' THEN a.Amount ELSE 0 END) AS ${type.replace(
                            /\s+/g,
                            '_',
                        )}_amount,
                        COUNT(DISTINCT CASE WHEN a.account_type = '${type}' THEN a.id ELSE NULL END) AS ${type.replace(
                            /\s+/g,
                            '_',
                        )}_account_count
                    `;
                }
            })
            .join(', ');

        const havingConditions = productType
            .map((type) => {
                if (type === 'FD' || type === 'MIS') {
                    if (new_renew === 'All') {
                        return `${type.replace(
                            /\s+/g,
                            '_',
                        )}_New_account_count > 0 OR ${type.replace(
                            /\s+/g,
                            '_',
                        )}_ReNew_account_count > 0 OR ${type.replace(
                            /\s+/g,
                            '_',
                        )}_Mixed_account_count > 0`;
                    } else {
                        return `${type.replace(
                            /\s+/g,
                            '_',
                        )}_${new_renew}_account_count > 0`;
                    }
                } else {
                    return `${type.replace(/\s+/g, '_')}_account_count > 0`;
                }
            })
            .join(' OR ');

        const sql = `
            SELECT 
                b.id AS branch_id,
                mem.id As member_id,
                b.name,
                mem.name As member_name,
                ${dynamicFields}
            FROM 
                branches AS b
            LEFT JOIN accounts a ON b.id = a.branch_id
            LEFT JOIN members mem ON mem.id = a.member_id
            WHERE 
            DefaultAC = '0'
            ${accountConditions}
            -- GROUP BY 
            -- b.id
            HAVING
            ${havingConditions}
            `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });
        // Calculate total account count and amount sum for all rows
        const individualTypeSums = productType.reduce((acc, type) => {
            if (type === 'FD' || type === 'MIS') {
                acc[`${type}_New_amount_sum`] = data.reduce(
                    (sum, row) =>
                        sum + row[`${type.replace(/\s+/g, '_')}_New_amount`],
                    0,
                );
                acc[`${type}_New_account_count_sum`] = data.reduce(
                    (sum, row) =>
                        sum +
                        row[`${type.replace(/\s+/g, '_')}_New_account_count`],
                    0,
                );
                acc[`${type}_ReNew_amount_sum`] = data.reduce(
                    (sum, row) =>
                        sum + row[`${type.replace(/\s+/g, '_')}_ReNew_amount`],
                    0,
                );
                acc[`${type}_ReNew_account_count`] = data.reduce(
                    (sum, row) =>
                        sum +
                        row[`${type.replace(/\s+/g, '_')}_ReNew_account_count`],
                    0,
                );
                acc[`${type}_Mixed_amount_sum`] = data.reduce(
                    (sum, row) =>
                        sum + row[`${type.replace(/\s+/g, '_')}_Mixed_amount`],
                    0,
                );
                acc[`${type}_Mixed_account_count`] = data.reduce(
                    (sum, row) =>
                        sum +
                        row[`${type.replace(/\s+/g, '_')}_Mixed_account_count`],
                    0,
                );
            } else {
                acc[`${type.replace(/\s+/g, '_')}_amount_sum`] = data.reduce(
                    (sum, row) =>
                        sum + row[`${type.replace(/\s+/g, '_')}_amount`],
                    0,
                );
                acc[`${type.replace(/\s+/g, '_')}_account_count`] = data.reduce(
                    (sum, row) =>
                        sum + row[`${type.replace(/\s+/g, '_')}_account_count`],
                    0,
                );
            }
            return acc;
        }, {});

        return {
            count: data.length,
            rows: data,
            ...individualTypeSums,
        };

        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
