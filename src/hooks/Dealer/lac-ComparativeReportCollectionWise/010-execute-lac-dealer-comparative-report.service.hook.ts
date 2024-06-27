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
export class LACDealerComparativeCollectionReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            console.log('previousData', previousData.fetchOptions);

            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            let accountType = previousData.fetchOptions['account_type'];
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

            console.log('loanAccountTypes', loanAccountTypes);
            console.log('accountType', accountType);

            // If productType is 'All', replace it with the respective account types
            if (accountType === null) {
                accountType = loanAccountTypes.flatMap((config) => {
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
            } else if (typeof accountType === 'string') {
                accountType = [accountType];
            } else {
                accountType = [];
            }

            const emiTransactiontype = 18;
            const penaltyTransactiontype = 52;
            const gstTransactiontype = [
                66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,
            ];
            console.log('accountTypes', accountType);

            // Create conditions for SQL query
            // Create conditions for SQL query
            const conditions = [];
            let productTypeCondition = '';

            if (dealer_id) {
                conditions.push(`a.dealer_id = ${dealer_id}`);
            }

            if (Array.isArray(accountType) && accountType.length > 0) {
                productTypeCondition = `a.account_type IN ('${accountType.join(
                    "','",
                )}')`;
            } else {
                productTypeCondition = `a.account_type = '${accountType}'`;
            }

            // if (dealer_id) {
            //     conditions.push(`a.dealer_id = ${dealer_id}`);
            // }
            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            // Generate SQL fields dynamically for each transaction type

            // COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${emiTransactiontype} THEN a.id ELSE NULL END) AS EMIAccountCount,
            // COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${penaltyTransactiontype} THEN a.id ELSE NULL END) AS PenaltyAccountCount,
            // COUNT(DISTINCT CASE WHEN tr.transaction_type_id IN (${gstTransactiontype}) THEN a.id ELSE NULL END) AS GSTAccountCount,
            const sql = `
            SELECT 
                d.name AS Dealer,
                COUNT(DISTINCT a.id) AS accountCount,
                SUM(CASE WHEN tr.transaction_type_id =${emiTransactiontype} THEN tr.amountCr ELSE 0 END) AS EmiAmount,
                SUM(CASE WHEN tr.transaction_type_id = ${penaltyTransactiontype} THEN tr.amountCr ELSE 0 END) AS PenaltyAmount,
                SUM(CASE WHEN tr.transaction_type_id IN (${gstTransactiontype}) THEN tr.amountCr ELSE 0 END) AS GSTAmount,
                SUM(CASE WHEN tr.transaction_type_id IN (${[
                    emiTransactiontype,
                    penaltyTransactiontype,
                    ...gstTransactiontype,
                ]}) THEN tr.amountCr ELSE 0 END) AS total_amount
            FROM 
                dealers AS d
            LEFT JOIN accounts a ON d.id = a.dealer_id
            LEFT JOIN transactions t ON a.id = t.reference_id
            LEFT JOIN transaction_row tr ON t.id = tr.transaction_id
            WHERE 
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                ${accountConditions} AND ${productTypeCondition}
            GROUP BY 
                d.id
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
