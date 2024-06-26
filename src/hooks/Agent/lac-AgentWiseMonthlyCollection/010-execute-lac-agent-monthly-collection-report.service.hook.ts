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
            const productType = previousData.fetchOptions['product'];
            const agent_id = previousData.fetchOptions['agent_id'];

            let accountTransactionType: { [key: string]: number };

            // Set transaction types based on product type
            if (productType === 'All') {
                accountTransactionType = { RD: 10, DDS: 20 };
            } else if (productType === 'Recurring') {
                accountTransactionType = { RD: 10 };
            } else if (productType === 'DDS') {
                accountTransactionType = { DDS: 20 };
            } else {
                throw new Error(`Invalid product type: ${productType}`);
            }

            console.log('accountTypes', productType);

            // Create conditions for SQL query
            const conditions = [];
            // if (agent_id) {
            //     conditions.push(`a.agent_id = ${agent_id}`);
            // }
            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            // Generate SQL fields dynamically for each transaction type
            const trTypes = Object.values(accountTransactionType).join(',');

            const sql = `
            SELECT 
                MAX(b.name) AS branch,
                CONCAT('BCCS-', ag.code_no, ' : ', m.name, ' [ ', m.FatherName, ' ]') AS member,
                SUM(CASE WHEN tr.transaction_type_id IN (${trTypes}) THEN tr.amountCr ELSE 0 END) AS EmiAmount,
                COUNT(DISTINCT CASE WHEN tr.transaction_type_id IN (${trTypes}) THEN a.id ELSE NULL END) AS accountCount
            FROM 
                agents AS ag
            LEFT JOIN accounts a ON ag.id = a.agent_id
            LEFT JOIN members m ON m.id = ag.member_id
            LEFT JOIN branches b ON b.id = a.branch_id
            LEFT JOIN transactions t ON a.id = t.reference_id
            LEFT JOIN transaction_row tr ON t.id = tr.transaction_id
            WHERE 
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                ${accountConditions}
            GROUP BY 
                ag.id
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
