import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
interface ReportRow {
    premium_amount: number;
    total_due_amount: number;
    // Add other fields if necessary
}
@Injectable()
export class LACDepositAccountLastEmiDueListReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            let accountType = previousData.fetchOptions['account_type'];
            const agent_id = previousData.fetchOptions['agent_id'];
            const member_id = previousData.fetchOptions['member_id'];
            const branch_id = previousData.fetchOptions['branch_id'];

            if (!accountType) {
                accountType = ['DDS', 'Recurring'];
            } else {
                accountType = [accountType];
            }

            const conditions = [];
            console.log('branch: ', branch_id);
            if (agent_id) conditions.push(`a.agent_id = ${agent_id}`);
            if (branch_id) conditions.push(`a.branch_id = ${branch_id}`);
            if (member_id) conditions.push(`a.member_id = ${member_id}`);
            if (accountType && accountType.length > 0) {
                conditions.push(
                    `a.account_type IN ('${accountType.join("','")}')`,
                );
            }

            conditions.push('a.DefaultAC = FALSE');
            conditions.push('a.MaturedStatus = FALSE');
            conditions.push('a.ActiveStatus = TRUE');

            const accountConditions =
                conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '';

            const sql = `
                SELECT 
                   -- a.id,
                    a.AccountNumber,
                   -- a.created_at,
                    m.name AS member_name,
                    m.FatherName,
                    m.PhoneNos,
                    m.CurrentAddress,
                    am.name AS Agent,
                    ag.code_no AS agent_code,
                    am.PhoneNos AS agent_phone,
                    MAX(p.DueDate) AS last_emi_date,
                    
                    (SELECT p1.Amount 
                        FROM premiums p1 
                        WHERE p1.account_id = a.id 
                        ORDER BY p1.id DESC LIMIT 1
                    ) AS premium_amount,
                     (
                        SELECT COUNT(*)
                        FROM premiums p1
                        WHERE p1.account_id = a.id
                        AND p1.PaidOn IS NOT NULL
                        AND p1.PaidOn <= '${to_date}'
                    ) AS paid_premium_count,
                    (
                        SELECT COUNT(*)
                        FROM premiums p2
                        WHERE p2.account_id = a.id
                        AND p2.DueDate <= '${to_date}'
                        AND (p2.PaidOn IS NULL OR p2.PaidOn >= '${to_date}')
                    ) AS due_premium_count,
                    ( SELECT SUM(p2.Amount)
                     FROM premiums p2
                     WHERE p2.account_id = a.id AND p2.DueDate <= '${to_date}' AND (p2.PaidOn IS NULL OR p2.PaidOn >= '${to_date}')) AS total_due_amount
                    
                FROM 
                    accounts a
                LEFT JOIN premiums p ON a.id = p.account_id
                LEFT JOIN (
                    SELECT 
                        p.account_id, 
                        MAX(p.DueDate) AS last_premium_date
                    FROM 
                        premiums p
                    WHERE 
                        p.DueDate BETWEEN '${from_date}' AND '${to_date}' 
                        AND p.PaidOn IS NULL
                    GROUP BY p.account_id
                ) lp ON a.id = lp.account_id
                LEFT JOIN members m ON a.member_id = m.id
                LEFT JOIN agents ag ON a.agent_id = ag.id
                LEFT JOIN members am ON ag.member_id = am.id
                WHERE ${accountConditions}
                AND lp.last_premium_date IS NOT NULL
                AND lp.last_premium_date BETWEEN '${from_date}' AND '${to_date}'
                GROUP BY a.id
                HAVING last_emi_date BETWEEN '${from_date}' AND '${to_date}'
            `;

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
                    acc.total_due_amount += Number(row.total_due_amount) || 0;
                    return acc;
                },
                {
                    premium_amount: 0,
                    total_due_amount: 0,
                },
            );

            return {
                count: data.length,
                rows: data,
                totals: totalSums,
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
