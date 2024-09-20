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
export class LACBranchGrowthReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const tillDate =
                new MyDate(previousData.fetchOptions['to_date']).toString() +
                ' 23:59:59';
            const financialYear = new MyDate(tillDate).getFinancialYear('both');
            const financialYearStartDate = financialYear.startDate;
            const financialYearEndDate = financialYear.endDate;
            console.log('financialYearStartDate', financialYearStartDate);
            console.log('financialYearEndDate', financialYearEndDate);
            const previousFinancialYearEndDate =
                new MyDate(financialYearStartDate).addDays(-1).toString() +
                ' 23:59:59';
            console.log(
                'previousFinancialYearEndDate',
                previousFinancialYearEndDate,
            );
            let productType = previousData.fetchOptions['product'];
            const accountType = previousData.fetchOptions['account_type'];

            const depositType = [
                'Recurring',
                'DDS',
                'FixedAndMis',
                'SavingAndCurrent',
            ];

            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

            const loanType = loanAccountTypes.flatMap((config) => {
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

            if (accountType === 'Deposit' && productType.length == 0) {
                productType = depositType;
            }
            if (accountType === 'Loan' && productType.length == 0) {
                productType = loanType;
            }
            const conditions = [];
            if (accountType === 'Loan') {
                const filedTypeList = productType
                    .map((type) => `'${type}'`)
                    .join(',');
                conditions.push(`a.account_type IN (${filedTypeList})`);
            } else if (accountType === 'Deposit') {
                const filedTypeList = productType
                    .map((type) => `'${type}'`)
                    .join(',');
                conditions.push(`a.SchemeGroup IN (${filedTypeList})`);
            } else if (accountType === null) {
                const filedType = [...depositType, ...loanType];
                console.log('filedType', filedType);
                const filedTypeList = filedType
                    .map((type) => `'${type}'`)
                    .join(',');
                conditions.push(`a.SchemeGroup IN (${filedTypeList})`);
            }

            const accountConditions =
                conditions.length > 0 ? `${conditions.join(' AND ')}` : '1=1';

            //     const sql = `
            //     SELECT
            //         b.id AS branch_id,
            //         b.name AS branch_name,
            //         -- SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) AS total_Amount_Cr,
            //         -- SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS total_Amount_Dr,
            //         SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) AS total_PreviousFY_Cr,
            //         SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS total_PreviousFY_Dr,
            //         ABS(
            //             (
            //                 SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                 SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //             )
            //                 )  AS Previous_FY_Balance,
            //         ABS(
            //             (
            //                 SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) - SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //             )
            //                 )  AS Current_FY_Balance,
            //         ABS(
            //                 (
            //                     SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                     SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //                 )
            //             ) -
            //             ABS(
            //                 (
            //                     SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                     SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //                 )
            //             ) AS Balance_Difference,
            //         CASE
            //             WHEN (
            //                 SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                 SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //             ) = 0 THEN NULL
            //             ELSE
            //                 CONCAT(
            //                     ROUND(
            //                         (
            //                             (
            //                                 SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                                 SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //                             ) -
            //                             (
            //                                 SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                                 SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //                             )
            //                         ) /
            //                         (
            //                             SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            //                             SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
            //                         ) * 100,
            //                         2
            //                     ),
            //                     ' %'
            //                 )
            //         END AS Growth_Percentage
            //     FROM
            //         branches AS b
            //     LEFT JOIN (
            //         SELECT
            //             account_id,
            //             branch_id,
            //             SUM(CASE WHEN created_at <= '${tillDate}'  THEN amountCr ELSE 0 END) AS total_Amount_Cr,
            //             SUM(CASE WHEN created_at <= '${tillDate}'  THEN amountDr ELSE 0 END) AS total_Amount_Dr,
            //             SUM(CASE WHEN created_at <= '${previousFinancialYearEndDate}' THEN amountCr ELSE 0 END) AS total_PreviousFY_Cr,
            //             SUM(CASE WHEN created_at <= '${previousFinancialYearEndDate}' THEN amountDr ELSE 0 END) AS total_PreviousFY_Dr
            //     FROM
            //         transaction_row
            //     GROUP BY
            //         account_id, branch_id
            // ) tr ON b.id = tr.branch_id
            // LEFT JOIN accounts a ON a.id = tr.account_id
            // WHERE
            // ${accountConditions}
            // GROUP BY
            //     b.id
            // HAVING
            //     Previous_FY_Balance <> 0
            // `;
            const sql = `
    WITH transaction_sums AS (
        SELECT 
            branch_id,
            account_id,
            SUM(CASE WHEN created_at <= '${tillDate}' THEN amountCr ELSE 0 END) AS total_Amount_Cr,
            SUM(CASE WHEN created_at <= '${tillDate}' THEN amountDr ELSE 0 END) AS total_Amount_Dr,
            SUM(CASE WHEN created_at <= '${previousFinancialYearEndDate}' THEN amountCr ELSE 0 END) AS total_PreviousFY_Cr,
            SUM(CASE WHEN created_at <= '${previousFinancialYearEndDate}' THEN amountDr ELSE 0 END) AS total_PreviousFY_Dr
        FROM 
            transaction_row
        GROUP BY 
            branch_id, account_id
    )
    SELECT 
        b.id AS branch_id,
        b.name AS branch_name,
        SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) AS total_PreviousFY_Cr,
        SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS total_PreviousFY_Dr,
        ABS(
            SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
        ) AS Previous_FY_Balance,
        ABS(
            SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
        ) AS Current_FY_Balance,
        ABS(
            SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) - 
            SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
        ) - ABS(
            SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
            SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
        ) AS Balance_Difference,
        CASE 
            WHEN SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) - 
                 SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0)) = 0 THEN NULL
            ELSE
                CONCAT(
                    ROUND(
                        (
                            ABS(
                                SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
                                SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
                            ) - 
                            ABS(
                                SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
                                SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
                            )
                        ) / 
                        ABS(
                            SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) - 
                            SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
                        ) * 100, 2
                    ),
                    ' %'
                )
        END AS Growth_Percentage
    FROM 
        branches AS b
    LEFT JOIN transaction_sums tr ON b.id = tr.branch_id
    LEFT JOIN accounts a ON a.id = tr.account_id
    WHERE 
        ${accountConditions}
    GROUP BY 
        b.id
    HAVING 
        Previous_FY_Balance <> 0
        
`;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(Previous_FY_Balance AS DECIMAL(15,2)), 0)) AS total_Previous_FY_Balance,
                        SUM(COALESCE(CAST(Current_FY_Balance AS DECIMAL(15,2)), 0)) AS total_Current_FY_Balance,
                        SUM(COALESCE(CAST(Balance_Difference AS DECIMAL(15,2)), 0)) AS total_Balance_Difference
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
                totals: totals[0],
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
