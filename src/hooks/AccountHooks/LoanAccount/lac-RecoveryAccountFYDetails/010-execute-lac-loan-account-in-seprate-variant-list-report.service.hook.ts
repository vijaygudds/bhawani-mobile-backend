import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACLoanAccountReportTypeDetailsFYWiseData extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        try {
            const from_date = previousData.fetchOptions['from_date'];
            let to_date =
                previousData.user.workingDate.toString() + ' 23:59:59';

            // Get Financial Year from from_date
            const myFromDate = new MyDate(from_date);
            const fy = myFromDate.getFinancialYearString();

            const [startYear, endYear] = fy.split('-');
            const fyStartDate = `${startYear}-04-01`;
            const fyEndDate = `${endYear}-03-31 23:59:59`;

            console.log('Financial Year:', fy, { fyStartDate, fyEndDate });

            // Set GROUP_CONCAT max length before query
            await this.sequelize.query(
                'SET SESSION group_concat_max_len = 1000000;',
            );

            const sql = `
            SELECT 
                'NODUES' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND  DueDate <= '${to_date}') = 0
                    AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND  DueDate <= '${to_date}') = 0
                --         AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = true
                AND (a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))
            
            UNION ALL
            
            SELECT 
                'NONSTARTER' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate <= '${to_date}') = 0
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') > 0
                    AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate <= '${to_date}') = 0
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') > 0
                --         AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = true
                AND (a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))
            
            UNION ALL
            
            SELECT 
                'DUELIST' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') > 0
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') <= 2
                    AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') > 0
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') <= 2
                --         AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = true
                AND (a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))
            
            UNION ALL
            
            SELECT 
                'HARDLIST' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') > 2
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') <= 4
                    AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') > 2
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') <= 4
                --         AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = true
                AND (a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))
            
            UNION ALL
            
            SELECT 
                'NPA' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') >= 5
                    AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate <= '${to_date}') >= 5
                --         AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= '${to_date}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = true
                AND (a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))
            
            UNION ALL
            
            SELECT 
                'TIMECOLLAPSE' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) < '${to_date}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) < '${to_date}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'
                AND a.ActiveStatus = true
                AND (a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))
            UNION ALL

            SELECT 
                'TOTAL_OPENED_IN_FY' AS Type,
                SUM(CASE 
                    WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                    THEN 1 ELSE 0 
                END) AS "${fy}"
                -- ,
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN DATE(a.created_at) >= '${fyStartDate}' AND DATE(a.created_at) <= '${fyEndDate}'
                --         THEN a.AccountNumber 
                --     END
                --     SEPARATOR ', '
                -- ) AS InAccount
            FROM 
                accounts AS a
            WHERE 
                a.DefaultAC = false 
                AND a.scheme_type = 'Loan'    
        `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });

            return {
                count: data.length,
                rows: data,
                financialYear: fy,
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
