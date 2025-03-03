import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';
import { TRA_DDS_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
interface ReportRow {
    DailyMonthlyDeposit: number;
    total_deposit: number;
    total_due: number;
    till_date_due: number;
    due_amount: number;
    // Add other fields if necessary
}
@Injectable()
export class LACDDSAccountEmiDueListReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const tillDate =
                new MyDate(previousData.fetchOptions['till_date']).toString() +
                ' 23:59:59';
            const agent_id = previousData.fetchOptions['agent_id'];
            const report_type = previousData.fetchOptions['report_type'];
            // const account_type = previousData.fetchOptions['account_type'];
            // console.log('Account', account_type);
            const conditions = [];
            if (agent_id) conditions.push(`a.agent_id = ${agent_id}`);
            // if (account_type)
            //     conditions.push(`a.account_type = ${account_type}`);

            // let reportCondition = '';
            // switch (report_type) {
            //     case 'Due List':
            //         reportCondition = `MAX(p.DueDate) > '${tillDate}'`;
            //         break;
            //     case 'Time Collapse':
            //         reportCondition = `MAX(p.DueDate) < '${tillDate}'`;
            //         break;
            //     default:
            //         reportCondition = '';
            //         break;
            // }
            conditions.push('a.DefaultAC = FALSE');
            conditions.push('a.MaturedStatus = FALSE');
            conditions.push('a.ActiveStatus = TRUE');
            conditions.push('a.account_type = "DDS"');

            const accountConditions =
                conditions.length > 0 ? conditions.join(' AND ') : '1=1';
            const transactionType = 20;
            const sql = `
                SELECT
                   -- a.id,
                    a.AccountNumber,
                    a.created_at,
                    (SELECT MAX(tr.created_at) FROM transaction_row tr WHERE tr.account_id = a.id AND tr.amountCr > 0 AND tr.transaction_type_id = ${transactionType}) AS last_transaction_date,
                    m.name AS member_name,
                    m.member_no,
                    m.FatherName,
                    m.PhoneNos,
                    m.PhoneNo1,
                    m.PhoneNo2,
                    m.CurrentAddress,
                    -- m.landmark,
                    (a.Amount / 30) AS DailyMonthlyDeposit,
                   -- a.Amount AS MonthlyDeposit,
                    
                 --  (ABS( DATEDIFF(
                 --   LEAST(
                 --       '${tillDate}', 
                 --       DATE_SUB(
                 --           (SELECT MAX(p.DueDate) 
                 --           FROM premiums p 
                 --           WHERE p.account_id = a.id 
                 --           AND p.PaidOn IS NULL
                 --           ), 
                 --           INTERVAL 1 MONTH)
                 --   ),
                 --   -- Reference point for the date difference (pre_emi and tillDate)
                 --   GREATEST(
                 --       '${tillDate}',
                 --       DATE_SUB(
                 --           (SELECT MAX(p.DueDate) 
                 --           FROM premiums p 
                 --           WHERE p.account_id = a.id 
                 --           AND p.PaidOn IS NULL
                 --           ), 
                 --           INTERVAL 1 MONTH
                 --       )
                 --   )
                 --   )) * (a.Amount / 30) + (SELECT COUNT(*) 
                 --                       FROM premiums p 
                 --                       WHERE p.account_id = a.id 
                 --                       AND p.DueDate < '${tillDate}' 
                 --                       ) * a.Amount) AS total_due,  
                    
                    (ABS(DATEDIFF(a.created_at, '${tillDate}')) * (a.Amount / 30)) AS total_due,                    

                    (SELECT SUM(tr.amountCr) 
                        FROM transaction_row tr 
                        WHERE tr.account_id = a.id 
                        AND tr.amountCr > 0 
                        AND tr.transaction_type_id = ${transactionType}) AS total_deposit,
                    
                    (ABS(DATEDIFF(a.created_at, '${tillDate}')) * (a.Amount / 30)) 
                    - (SELECT SUM(tr.amountCr) 
                         FROM transaction_row tr 
                         WHERE tr.account_id = a.id 
                         AND tr.amountCr > 0 
                         AND tr.transaction_type_id = ${transactionType}
                     ) AS till_date_due, 
                    -- (
                    --     ABS(DATEDIFF(
                    --         LEAST(
                    --             '${tillDate}', 
                    --             DATE_SUB(
                    --                 (SELECT MAX(p.DueDate) 
                    --                 FROM premiums p 
                    --                 WHERE p.account_id = a.id 
                    --                 AND p.PaidOn IS NULL
                    --                 ), 
                    --                 INTERVAL 1 MONTH
                    --             )
                    --         ),
                    --         GREATEST(
                    --             '${tillDate}',
                    --             DATE_SUB(
                    --                 (SELECT MAX(p.DueDate) 
                    --                 FROM premiums p 
                    --                 WHERE p.account_id = a.id 
                    --                 AND p.PaidOn IS NULL
                    --                 ), 
                    --                 INTERVAL 1 MONTH
                    --             )
                    --         )
                    --     )) * (a.Amount / 30) + (SELECT COUNT(*) 
                    --         FROM premiums p 
                    --         WHERE p.account_id = a.id 
                    --         AND p.DueDate < '${tillDate}' 
                    --     ) * a.Amount
                    -- ) - (SELECT SUM(tr.amountCr) 
                    --     FROM transaction_row tr 
                    --     WHERE tr.account_id = a.id 
                    --     AND tr.amountCr > 0 
                    --     AND tr.transaction_type_id = ${transactionType}
                    -- ) AS till_date_due,
                    am.name AS agent,
                    am.PhoneNos AS agent_phone,
                    ag.code_no AS agent_code,
                    a.scheme_json->>'$.name' AS Scheme
                FROM
                    accounts a
                    LEFT JOIN members m ON a.member_id = m.id
                    LEFT JOIN agents ag ON a.agent_id = ag.id
                    LEFT JOIN members am ON ag.member_id = am.id
                WHERE
                    ${accountConditions}
                    `;
            // HAVING
            //     ${reportCondition}

            // const data = await this.sequelize.query(sql, {
            //     type: QueryTypes.SELECT,
            // });
            const data: ReportRow[] = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            // Calculate total sums
            const totalSums = data.reduce(
                (acc, row) => {
                    acc.totalDailyMonthlyDeposit +=
                        row.DailyMonthlyDeposit || 0;
                    acc.totalDeposit += row.total_deposit || 0;
                    acc.totalDueAmount += row.total_due || 0;
                    // acc.totalDue += row.total_due || 0;
                    acc.totalDueTillDate += row.till_date_due || 0;
                    return acc;
                },
                {
                    totalDailyMonthlyDeposit: 0,
                    totalDeposit: 0,
                    // totalDue: 0,
                    totalDueAmount: 0,
                    totalDueTillDate: 0,
                },
            );

            return {
                count: data.length,
                rows: data,
                totals: totalSums,
            };

            // return {
            //     count: data.length,
            //     rows: data,
            // };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
