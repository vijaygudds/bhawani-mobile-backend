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
            const recovery_type = previousData.fetchOptions['recovery_type'];
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });
            console.log('loanAccountTypes', loanAccountTypes);
            console.log('accountType', accountType);

            // If productType is 'All', replace it with the respective account types
            if (accountType === 'All') {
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
            const penaltyTransactiontype = [52, 97];
            const gstTransactiontype = [
                66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,
            ];
            const AllTransactionTypes = [
                18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,
                86, 87, 13, 92, 93, 94, 97,
            ];
            const jv = 13;
            const timeOver = 92;
            const preCloser = 93;
            const otherAmount = 94;
            const discount = 95;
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

            if (dealer_id) {
                conditions.push(`a.dealer_id = ${dealer_id}`);
            }
            if (recovery_type !== 'All') {
                switch (recovery_type) {
                    case 'is_in_legal':
                        // conditions.push(
                        //     `a.is_in_legal = true AND a.legal_filing_date <= tr.created_at`,
                        // );
                        conditions.push(`a.is_in_legal = true`);
                        break;
                    case 'is_given_for_legal_process':
                        // conditions.push(
                        //     `a.is_in_legal = false AND a.is_in_arbitration = false AND a.is_given_for_legal_process = true AND a.legal_process_given_date BETWEEN '${from_date}' AND '${to_date}'`,
                        // );
                        // conditions.push(
                        //     `a.is_in_legal = false AND a.is_in_arbitration = false AND a.is_given_for_legal_process = true AND a.legal_process_given_date <= tr.created_at`,
                        // );
                        conditions.push(
                            `a.is_in_legal = false AND a.is_in_arbitration = false AND a.is_given_for_legal_process = true`,
                        );
                        break;
                    // case 'is_in_recovery':
                    //     conditions.push(
                    //         `a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL) OR a.legal_process_given_date > tr.created_at`,
                    //     );
                    //     break;
                    case 'is_in_recovery':
                        conditions.push(`

                                        (
                                            a.legal_process_given_date IS NULL
                                            OR a.legal_process_given_date NOT BETWEEN '${from_date}' AND '${to_date}'
                                        )
                                        AND (
                                            a.is_given_for_legal_process = false
                                            OR a.legal_process_given_date > '${to_date}'
                                        )

                                            `);

                        // conditions.push(
                        //     `a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL)`,
                        // );
                        break;
                    case 'is_in_arbitration':
                        // conditions.push(
                        //     `a.is_in_arbitration = true AND a.arbitration_on <= tr.created_at`,
                        // );
                        conditions.push(`a.is_in_arbitration = true`);
                        break;
                }
            }
            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            // Generate SQL fields dynamically for each transaction type

            // COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${emiTransactiontype} THEN a.id ELSE NULL END) AS EMIAccountCount,
            // COUNT(DISTINCT CASE WHEN tr.transaction_type_id = ${penaltyTransactiontype} THEN a.id ELSE NULL END) AS PenaltyAccountCount,
            // COUNT(DISTINCT CASE WHEN tr.transaction_type_id IN (${gstTransactiontype}) THEN a.id ELSE NULL END) AS GSTAccountCount,
            const sql = `
                SELECT 
                    d.id,
                    d.name AS Dealer,
                    COALESCE(tr.accountCount, 0) AS accountCount,
                    COALESCE(tr.EmiAmount, 0) AS EmiAmount,
                    COALESCE(tr.PenaltyAmount, 0) AS PenaltyAmount,
                    COALESCE(tr.GSTAmount, 0) AS GSTAmount,
                    COALESCE(tr.TimeOverAmount, 0) AS TimeOverAmount,
                    COALESCE(tr.PreCloserAmount, 0) AS PreCloserAmount,
                    COALESCE(tr.OtherAmount, 0) AS OtherAmount,
                    COALESCE(tr.JVAmount, 0) AS JVAmount,
                    COALESCE(tr.DiscountAmount, 0) AS DiscountAmount,
                    COALESCE(tr.EmiAmount, 0) + COALESCE(tr.PenaltyAmount, 0) + COALESCE(tr.GSTAmount, 0) + COALESCE(tr.TimeOverAmount, 0) + COALESCE(tr.PreCloserAmount, 0) + COALESCE(tr.OtherAmount, 0) + COALESCE(tr.JVAmount, 0) + COALESCE(tr.DiscountAmount, 0)  AS total_amount
                FROM 
                    dealers AS d
                LEFT JOIN (
                    SELECT 
                        a.dealer_id,
                        COUNT(DISTINCT a.id) AS accountCount,
                        SUM(CASE WHEN tr.transaction_type_id = ${emiTransactiontype} THEN tr.amountCr ELSE 0 END) AS EmiAmount,
                        SUM(CASE WHEN tr.transaction_type_id IN (${penaltyTransactiontype.join(
                            ',',
                        )}) THEN tr.amountCr ELSE 0 END) AS PenaltyAmount,
                        SUM(CASE WHEN tr.transaction_type_id IN (${gstTransactiontype.join(
                            ',',
                        )}) THEN tr.amountCr ELSE 0 END) AS GSTAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${timeOver} THEN tr.amountCr ELSE 0 END) AS TimeOverAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${preCloser} THEN tr.amountCr ELSE 0 END) AS PreCloserAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${otherAmount} THEN tr.amountCr ELSE 0 END) AS OtherAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${jv} THEN tr.amountCr ELSE 0 END) AS JVAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${discount} THEN tr.amountCr ELSE 0 END) AS DiscountAmount
                    FROM 
                        accounts a
                    JOIN transaction_row tr ON a.id = tr.account_id
                    WHERE 
                        tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                        AND
                        tr.transaction_type_id IN (${AllTransactionTypes.join(
                            ',',
                        )})
                        AND tr.amountCr > 0  -- ✅ Yahan add karein
                        AND ${productTypeCondition}
                        ${accountConditions}
                    GROUP BY 
                        a.dealer_id
                ) AS tr ON d.id = tr.dealer_id
                 HAVING accountCount > 0
                `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });
            const sumSql = `
                SELECT 
                    COUNT(DISTINCT a.id) AS accountTotalCount, 
                    SUM(CASE WHEN tr.transaction_type_id = ${emiTransactiontype} THEN tr.amountCr ELSE 0 END) AS SumEmiAmount,
                    SUM(CASE WHEN tr.transaction_type_id IN (${penaltyTransactiontype.join(
                        ',',
                    )}) THEN tr.amountCr ELSE 0 END) AS SumPenaltyAmount,
                    SUM(CASE WHEN tr.transaction_type_id = ${timeOver} THEN tr.amountCr ELSE 0 END) AS SumTimeOverAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${preCloser} THEN tr.amountCr ELSE 0 END) AS SumPreCloserAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${otherAmount} THEN tr.amountCr ELSE 0 END) AS SumOtherAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${jv} THEN tr.amountCr ELSE 0 END) AS SumJVAmount,
                        SUM(CASE WHEN tr.transaction_type_id = ${discount} THEN tr.amountCr ELSE 0 END) AS SumDiscountAmount,
                    SUM(CASE WHEN tr.transaction_type_id IN (${gstTransactiontype.join(
                        ',',
                    )}) THEN tr.amountCr ELSE 0 END) AS SumGSTAmount,
                    SUM(CASE WHEN tr.transaction_type_id IN (${AllTransactionTypes.join(
                        ',',
                    )}) THEN tr.amountCr ELSE 0 END) AS SumTotalAmount
                FROM 
                    accounts a
                JOIN transaction_row tr ON a.id = tr.account_id
                WHERE 
                    tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND tr.transaction_type_id IN (${AllTransactionTypes.join(
                        ',',
                    )})
                    AND tr.amountCr > 0  -- ✅ Yahan add karein
                    AND ${productTypeCondition}
                    ${accountConditions}
                HAVING accountTotalCount > 0
                `;

            const sumData = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
            });

            return {
                count: data.length,
                rows: data,
                sumRows: sumData[0],
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
