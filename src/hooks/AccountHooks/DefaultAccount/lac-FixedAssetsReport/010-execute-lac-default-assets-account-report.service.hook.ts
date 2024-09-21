import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { MyDate } from 'src/helper/my-date';
import { TRA_DEPRECIATION_AMOUNT_CALCULATED } from 'src/dto/constants';

@Injectable()
export class LACBranchWiseFixedAssetsAccountReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const branch_id = previousData.fetchOptions['branch_id'];
            const fixed_assets_type =
                previousData.fetchOptions['fixed_assets_type'];
            // const from_date = previousData.fetchOptions['from_date'];
            const to_date =
                new MyDate(previousData.fetchOptions['to_date']).toString() +
                ' 23:59:59';
            const financialYear = new MyDate(to_date).getFinancialYear('both');
            const financialYearStartDate = financialYear.startDate;
            const sepEndDate =
                new MyDate(financialYear.startDate)
                    .addMonths(5) // Change to 5 to get September 30th
                    .lastDateOfMonth()
                    .toString() + ' 23:59:59';
            const octStartDate = new MyDate(financialYear.startDate)
                .addMonths(6) // Change to 6 to get October 1st
                .firstDateOfMonth()
                .toString();
            const financialYearEndDate = financialYear.endDate + ' 23:59:59';
            console.log('financialYearStartDate', financialYearStartDate);
            console.log('sepEndDate ==>', sepEndDate);
            console.log('octStartDate ==>', octStartDate);
            console.log('financialYearEndDate', financialYearEndDate);

            const previousFinancialYearEndDate =
                new MyDate(financialYearStartDate).addDays(-1).toString() +
                ' 23:59:59';
            let assets_type: string[] = [];

            // throw new Error('vljsdflkjfl');
            const conditions = [];
            if (branch_id) {
                conditions.push(`a.branch_id = ${branch_id}`);
            }

            if (fixed_assets_type !== 'All') {
                // assets_type = [
                //     'All',
                //     'Fixed Assets',
                //     'plant & machionary',
                //     'computer & printer',
                //     'furniture & fix',
                // ];
                assets_type = [fixed_assets_type];
            }

            if (assets_type.length > 0) {
                conditions.push(
                    `a.SchemeGroup IN ('${assets_type.join(',')}')`,
                );
            }

            const conditionString = conditions.length
                ? `AND ${conditions.join(' AND ')}`
                : '';
            const sql = `
            WITH BaseData AS (
                SELECT 
                    a.id,
                    a.branch_id,
                    b.name AS branch_name,
                    a.scheme_name AS items,
                    a.scheme_id,
                    CAST(a.scheme_json->>'$.DepriciationPercentBeforeSep' AS DECIMAL(10,2)) AS applicable_full_rate,
                    CAST(a.scheme_json->>'$.DepriciationPercentAfterSep' AS DECIMAL(10,2)) AS applicable_half_rate,
                    SUM(CASE 
                            WHEN tr.created_at <= '${previousFinancialYearEndDate}' 
                            THEN tr.amountDr - tr.amountCr 
                            ELSE 0 
                        END) AS OP_wdv,
                    SUM(CASE 
                            WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${sepEndDate}' 
                            THEN tr.amountDr 
                            ELSE 0 
                        END) AS purchase_full_rate,
                    SUM(CASE 
                            WHEN tr.created_at BETWEEN '${octStartDate}' AND '${financialYearEndDate}' 
                            THEN tr.amountDr 
                            ELSE 0 
                        END) AS purchase_half_rate,
                    SUM(CASE 
                            WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${sepEndDate}' 
                            THEN tr.amountDr 
                            ELSE 0 
                        END) AS wdv_full_rate_Dr,
                    SUM(CASE 
                            WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${sepEndDate}' 
                            THEN tr.amountCr 
                            ELSE 0 
                        END) AS wdv_full_rate_Cr,
                    SUM(CASE 
                            WHEN tr.transaction_type_id = 15 
                            AND tr.created_at BETWEEN '${financialYearStartDate}' AND '${financialYearEndDate}'
                            AND t.Narration LIKE '%full rate%'
                            THEN tr.amountCr 
                            ELSE 0 
                        END) AS tr_dep_full_rate,
                    SUM(CASE 
                            WHEN tr.transaction_type_id = 15 
                            AND tr.created_at BETWEEN '${financialYearStartDate}' AND '${financialYearEndDate}'
                            AND t.Narration LIKE '%half rate%'
                            THEN tr.amountCr 
                            ELSE 0 
                        END) AS tr_dep_half_rate,
                     SUM(CASE 
                        WHEN tr.created_at BETWEEN '${octStartDate}' AND '${financialYearEndDate}' AND tr.transaction_type_id NOT IN (15) 
                        THEN (tr.amountDr - tr.amountCr) 
                        ELSE 0 
                    END)  AS wdv_half_rate,
                    
                    SUM(CASE 
                            WHEN tr.created_at BETWEEN '${octStartDate}' AND '${financialYearEndDate}' AND tr.transaction_type_id NOT IN (15)
                            THEN tr.amountCr 
                            ELSE 0 
                        END) AS sale
                FROM 
                    accounts AS a
                LEFT JOIN 
                    branches b ON b.id = a.branch_id
                LEFT JOIN 
                    transaction_row tr ON a.id = tr.account_id
                LEFT JOIN 
                    transactions t ON t.id = tr.transaction_id
                    
                    
                WHERE 
                    a.account_type = 'Default'
                    AND a.branch_id != 7
                    AND a.ActiveStatus = TRUE
                    AND a.scheme_json->'$.isDepriciable' = 1
                    ${conditionString}
                GROUP BY 
                    a.id, a.branch_id, b.name, a.scheme_name, a.scheme_id
            ),
            DepreciationData AS (
                SELECT 
                    id,
                    branch_id,
                    branch_name,
                    items,
                    scheme_id,
                    applicable_full_rate,
                    applicable_half_rate,
                    OP_wdv,
                    sale,
                    purchase_full_rate,
                    purchase_half_rate,
                    (OP_wdv + wdv_full_rate_Dr - wdv_full_rate_Cr) AS wdv_full_rate,
                    wdv_half_rate,
                    
                    ((OP_wdv + wdv_full_rate_Dr - wdv_full_rate_Cr) + wdv_half_rate) AS total_wdv,
                    ROUND(((OP_wdv + wdv_full_rate_Dr - wdv_full_rate_Cr) * applicable_full_rate / 100)) AS dep_full_rate,
                    tr_dep_full_rate,
                    ROUND((wdv_half_rate * applicable_half_rate / 100)) AS dep_half_rate,
                    tr_dep_half_rate
                FROM 
                    BaseData
            )
            SELECT 
                *,
                (dep_full_rate + dep_half_rate) AS total_depreciation,
                ROUND((total_wdv - (dep_full_rate + dep_half_rate)),2) AS closing_wdv
            FROM 
                DepreciationData
        `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { to_date, branch_id },
            });

            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(dep_full_rate AS DECIMAL(15,2)), 0)) AS total_dep_full_rate,
                        SUM(COALESCE(CAST(dep_half_rate AS DECIMAL(15,2)), 0)) AS total_dep_half_rate,
                        SUM(COALESCE(CAST(tr_dep_full_rate AS DECIMAL(15,2)), 0)) AS total_tr_dep_full_rate,
                        SUM(COALESCE(CAST(tr_dep_half_rate AS DECIMAL(15,2)), 0)) AS total_tr_dep_half_rate
                    FROM (
                        ${sql}
                    ) AS subquery
                `;

            const totals = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
                replacements: { to_date, branch_id },
            });

            return {
                count: data.length,
                rows: data,
                totals: totals[0],
            };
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
