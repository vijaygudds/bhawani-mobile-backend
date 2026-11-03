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
        const {
            from_date,
            to_date,
            account_type,
            new_renew,
            ActiveStatus,
            branch_id,
        } = previousData.fetchOptions as any;

        const accountTypes = await this.getAccountTypes();
        // const accountTransactionType = { Recurring: 10, DDS: 20 };
        const accountTransactionType = { Recurring: [10, 99], DDS: [20, 99] };

        const conditions = this.buildConditions(
            new_renew,
            ActiveStatus,
            branch_id,
        );
        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        const fields = this.generateFields(
            account_type,
            accountTypes,
            accountTransactionType,
            from_date,
            to_date,
        );

        const sql = this.buildSql(
            fields,
            from_date,
            to_date,
            accountConditions,
        );

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
            raw: true,
        });

        const totalSumRows = this.calculateTotals(
            data,
            account_type,
            accountTypes,
            accountTransactionType,
        );

        return {
            count: data.length,
            rows: data,
            totalSumRows,
        };
    }

    private async getAccountTypes(): Promise<string[]> {
        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
            raw: true,
        });

        return loanAccountTypes.flatMap((config) => {
            if (Array.isArray(config.config_value)) {
                return config.config_value.map(
                    (item: { value: string }) => item.value,
                );
            }
            return [];
        });
    }

    private buildConditions(
        new_renew: string,
        ActiveStatus: string,
        branch_id: number,
    ): string[] {
        const conditions = [];
        if (new_renew !== 'All')
            conditions.push(`a.new_or_renew = '${new_renew}'`);
        if (ActiveStatus !== 'All')
            conditions.push(`a.ActiveStatus = '${ActiveStatus}'`);
        if (branch_id) conditions.push(`a.branch_id = ${branch_id}`);
        return conditions;
    }

    private generateFields(
        accountType: string,
        accountTypes: string[],
        // accountTransactionType: Record<string, number>,
        accountTransactionType: Record<string, number[]>,
        from_date: string,
        to_date: string,
    ): string {
        if (accountType === 'Loan') {
            return accountTypes
                .map(
                    (type) => `
                COUNT(DISTINCT CASE WHEN a.account_type = '${type}' AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN a.id ELSE NULL END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_accounts_count,
                SUM(CASE WHEN a.account_type = '${type}' AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN tr.amountCr ELSE 0 END) AS ${type.replace(
                    /\s+/g,
                    '_',
                )}_amount
            `,
                )
                .join(',');
        } else {
            // return Object.entries(accountTransactionType)
            //     .map(
            //         ([key, tr_type]) => `
            //     SUM(CASE WHEN a.account_type = '${key}' AND tr.transaction_type_id = ${tr_type} AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN tr.amountCr ELSE 0 END) AS ${key}_amount,
            //     COUNT(DISTINCT CASE WHEN a.account_type = '${key}' AND tr.transaction_type_id = ${tr_type} AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN a.id ELSE NULL END) AS ${key}_accounts_count

            // `,
            //     )
            //     .join(', ');
            return Object.entries(accountTransactionType)
                .map(([key, tr_types]) => {
                    const ids = tr_types.join(', ');
                    return `
                SUM(CASE WHEN a.account_type = '${key}' AND tr.transaction_type_id IN (${ids}) AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN tr.amountCr ELSE 0 END) AS ${key}_amount,
                COUNT(DISTINCT CASE WHEN a.account_type = '${key}' AND tr.transaction_type_id IN (${ids}) AND tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' THEN a.id ELSE NULL END) AS ${key}_accounts_count
            `;
                })
                .join(', ');
        }
    }

    private buildSql(
        fields: string,
        from_date: string,
        to_date: string,
        accountConditions: string,
    ): string {
        return `
            SELECT 
                b.id AS branch_id,
                b.name,
                ${fields}
            FROM 
                branches AS b
            LEFT JOIN accounts a ON b.id = a.branch_id
            LEFT JOIN transaction_row tr ON a.id = tr.account_id
            WHERE 
                DefaultAC = '0' AND
                tr.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59' 
                AND tr.transaction_type_id IN (10, 20, 18, 52, 55, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,99)
                ${accountConditions}
            GROUP BY 
                b.id
        `;
    }

    private calculateTotals(
        data: any[],
        accountType: string,
        accountTypes: string[],
        // accountTransactionType: Record<string, number>,
        accountTransactionType: Record<string, number[]>,
    ): Record<string, number> {
        if (accountType === 'Loan') {
            return accountTypes.reduce((totals, type) => {
                const typeKey = type.replace(/\s+/g, '_');
                totals[`${typeKey}_total_count`] = data.reduce(
                    (sum, row) => sum + (row[`${typeKey}_accounts_count`] || 0),
                    0,
                );
                totals[`${typeKey}_total_amount`] = data.reduce(
                    (sum, row) => sum + (row[`${typeKey}_amount`] || 0),
                    0,
                );
                return totals;
            }, {});
        } else {
            return Object.keys(accountTransactionType).reduce((totals, key) => {
                totals[`${key}_total_amount`] = data.reduce(
                    (sum, row) => sum + (row[`${key}_amount`] || 0),
                    0,
                );
                totals[`${key}_total_count`] = data.reduce(
                    (sum, row) => sum + (row[`${key}_accounts_count`] || 0),
                    0,
                );
                return totals;
            }, {});
        }
    }
}
