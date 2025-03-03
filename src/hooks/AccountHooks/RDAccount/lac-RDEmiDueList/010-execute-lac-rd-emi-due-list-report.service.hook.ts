import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';
interface ReportRow {
    premium_amount: number;
    total_amount: number;
    // Add other fields if necessary
}
@Injectable()
export class LACRDAccountEmiDueListReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const tillDate =
                new MyDate(previousData.fetchOptions['till_date']).toString() +
                ' 23:59:59';
            const checkDueDateCount = new MyDate(
                previousData.fetchOptions['till_date'],
            ).toString();
            const accountType = previousData.fetchOptions['account_type'];
            const report_type = previousData.fetchOptions['report_type'];
            const agent_id = previousData.fetchOptions['agent_id'];
            const due_premium_sorting =
                previousData.fetchOptions['due_premium_sorting'];

            const conditions = [];
            if (agent_id) conditions.push(`a.agent_id = ${agent_id}`);
            if (accountType)
                conditions.push(`a.account_type = '${accountType}'`);
            let reportCondition = '';
            switch (report_type) {
                case 'Due List':
                    reportCondition = `MAX(p.DueDate) > '${tillDate}'`;
                    break;
                case 'Time Collapse':
                    reportCondition = `MAX(p.DueDate) < '${tillDate}'`;
                    break;
                default:
                    reportCondition = '';
                    break;
            }
            conditions.push('a.DefaultAC = FALSE');
            conditions.push('a.MaturedStatus = FALSE');
            conditions.push('a.ActiveStatus = TRUE');
            const accountConditions =
                conditions.length > 0 ? conditions.join(' AND ') : '1=1';
            let transactionType = null;
            if (accountType === 'Recurring') {
                transactionType = 10;
            } else {
                transactionType = 20;
            }

            let duePremiumCondition = '';
            if (due_premium_sorting === 'Above') {
                duePremiumCondition = 'due_premium_count > 4';
            } else if (due_premium_sorting !== 'All') {
                duePremiumCondition = `due_premium_count = ${due_premium_sorting}`;
            } else {
                duePremiumCondition = 'due_premium_count > 0';
            }
            const sql = `
                SELECT 
                   -- a.id,
                    a.AccountNumber,
                    a.created_at,
                    m.name AS member_name,
                    m.member_no,
                    m.FatherName,
                    m.PhoneNos,
                    m.PhoneNo1,
                    m.PhoneNo2,
                    m.CurrentAddress,
                    am.name AS Agent,
                    ag.code_no AS agent_code,
                    am.PhoneNos AS agent_phone,
                    SUM(CASE WHEN p.PaidOn IS NOT NULL AND p.PaidOn <= '${tillDate}' THEN 1 ELSE 0 END) AS paid_premium_count,
                    -- SUM(CASE WHEN p.DueDate < '${tillDate}' AND (p.PaidOn IS NULL OR p.PaidOn >= '${tillDate}') THEN 1 ELSE 0 END) AS due_premium_count,
                    SUM(CASE 
                    WHEN p.DueDate < '${checkDueDateCount}' 
                    AND (p.PaidOn IS NULL OR p.PaidOn > '${tillDate}') 
                    THEN 1 
                    ELSE 0 
                    END) AS due_premium_count,
                    MAX(p.DueDate) AS last_premium,
                    (SELECT MAX(tr.created_at) 
                        FROM transaction_row tr 
                        WHERE tr.account_id = a.id 
                        AND tr.amountCr > 0 
                        AND tr.transaction_type_id IN ('${transactionType}') 
                    ) AS last_transaction_date,
                    -- (SELECT p1.Amount 
                    --     FROM premiums p1 
                    --     WHERE p1.account_id = a.id 
                    --     ORDER BY p1.id DESC LIMIT 1
                    -- ) AS premium_amount,
                    CAST((SELECT p1.Amount 
                        FROM premiums p1 
                        WHERE p1.account_id = a.id 
                        ORDER BY p1.id DESC LIMIT 1
                    ) AS DECIMAL(10, 2)) AS premium_amount,
                    SUM(CASE WHEN p.DueDate <= '${tillDate}' AND (p.PaidOn IS NULL OR p.PaidOn >= '${tillDate}') THEN p.Amount ELSE 0 END) AS total_amount
                FROM 
                    accounts a
                LEFT JOIN premiums p ON a.id = p.account_id
                LEFT JOIN members m ON a.member_id = m.id
                LEFT JOIN agents ag ON a.agent_id = ag.id
                LEFT JOIN members am ON ag.member_id = am.id
                WHERE ${accountConditions} AND a.MaturedStatus = FALSE
                GROUP BY a.id
                HAVING ${reportCondition} AND ${duePremiumCondition}
                `;
            // HAVING ${reportCondition} AND due_premium_count > 0

            // const data = await this.sequelize.query(sql, {
            //     type: QueryTypes.SELECT,
            // });
            const data: ReportRow[] = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            // Calculate total sums
            const totalSums = data.reduce(
                (acc, row) => {
                    acc.premium_amount += Number(row.premium_amount) || 0;
                    acc.total += Number(row.total_amount) || 0;
                    return acc;
                },
                {
                    premium_amount: 0,
                    total: 0,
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
