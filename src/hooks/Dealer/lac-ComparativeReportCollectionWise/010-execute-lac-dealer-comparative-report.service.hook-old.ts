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
        console.log('previousData', previousData.fetchOptions);
        const from_date = new MyDate(previousData.fetchOptions['from_date'])
            .firstDateOfMonth()
            .toString();
        const to_date =
            new MyDate(previousData.fetchOptions['to_date'])
                .lastDateOfMonth()
                .toString() + ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const dealer_id = previousData.fetchOptions['dealer_id'];

        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });

        // const loanType = loanAccountTypes.flatMap((config) => {
        //     if (Array.isArray(config.config_value)) {
        //         return config.config_value.map(
        //             (item: { value: string }) => item.value,
        //         );
        //     } else {
        //         console.error(
        //             'config_value is not an array:',
        //             config.config_value,
        //         );
        //         return [];
        //     }
        // });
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

        const filedTypeList = filedType.map((type) => `'${type}'`).join(',');
        const conditions = [`a.account_type IN (${filedTypeList})`];

        const emiTransactiontype = [18, 99];
        const penaltyTransactiontype = 52;
        const gstTransactiontype = [
            66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,
        ];

        const accountConditions = `
            ${branch_id ? `AND tr.branch_id = ${branch_id}` : ''}
            ${dealer_id ? `AND a.dealer_id = ${dealer_id}` : ''}
            ${ActiveStatus ? `AND a.ActiveStatus = '${ActiveStatus}'` : ''}
        `;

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
        console.log('account_type', filedType);
        // Generate SQL fields dynamically for each month/year combination and transaction type
        const monthFields = months
            .map(({ month, year, formatted }) =>
                filedType
                    .map(
                        (type) => `
                
                SUM(CASE WHEN a.account_type = '${type}' AND tr.transaction_type_id IN (${emiTransactiontype}) AND EXTRACT(MONTH FROM tr.created_at) = ${month} AND EXTRACT(YEAR FROM tr.created_at) = ${year} THEN tr.amountCr ELSE 0 END) AS ${type.replace(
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
                   ...emiTransactiontype,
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
                d.name As Dealer,
                -- d.properitor_name,
                -- d.properitor_phone_no_1,
                -- d.product,
                COUNT(DISTINCT a.id) AS accountCount
                ${monthFields ? ', ' + monthFields : ''}
            FROM 
                dealers AS d
            LEFT JOIN accounts a ON d.id = a.dealer_id
            LEFT JOIN branches b ON b.id = a.branch_id
            LEFT JOIN transactions t ON a.id = t.reference_id
            LEFT JOIN transaction_row tr ON t.id = tr.transaction_id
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

        return {
            count: data.length,
            rows: data,
        };
    }
}
