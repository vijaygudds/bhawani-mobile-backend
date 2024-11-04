import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACAgentOperativeORInActiveDetailsReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const months = previousData.fetchOptions['month'];
            const agent_status = previousData.fetchOptions['agent_status'];
            const agent_id = previousData.fetchOptions['agent_id'];

            const from_date = previousData.user.workingDate
                .addMonths(-months)
                .firstDateOfMonth()
                .toString();
            const to_date =
                previousData.user.workingDate
                    .firstDateOfMonth()
                    .addDays(-1)
                    .toString() + ' 23:59:59';

            const conditions = [];
            if (agent_id) {
                conditions.push(`ag.id = ${agent_id}`);
            }
            conditions.push(`ag.ActiveStatus = 1`);

            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            let sql;
            if (agent_status?.toLowerCase() === 'operative') {
                // Query for agents who have accounts in the date range
                sql = `
                SELECT DISTINCT
                    b.name AS branch,
                    CONCAT('BCCS-', ag.code_no, ' : ', m.name, ' [ ', IFNULL(m.FatherName, ''), ' ]') AS \`code/member\`,
                    m.PhoneNos AS phone_number,
                    m.CurrentAddress,
                    (
                        SELECT DATE_FORMAT(MAX(created_at), '%d-%m-%Y')
                        FROM accounts
                        WHERE agent_id = ag.id
                    ) as last_Account_created,
                    ag.id,
                    c.name cadre,
                    'Operative' as status,
                    ag.added_by
                FROM 
                    agents ag
                INNER JOIN 
                    accounts a ON ag.id = a.agent_id
                JOIN 
                    members m ON m.id = ag.member_id
                LEFT JOIN 
                    accounts saving_Acc ON saving_Acc.id = ag.account_id
                JOIN 
                    branches b ON b.id = saving_Acc.branch_id
                JOIN 
                    cadres c ON c.id = ag.cadre_id
                WHERE 
                    EXISTS (
                        SELECT 1 
                        FROM accounts acc 
                        WHERE acc.agent_id = ag.id 
                        AND acc.created_at BETWEEN '${from_date}' AND '${to_date}'
                    )
                    ${accountConditions}
                ORDER BY 
                    b.name, ag.code_no
                `;
            } else if (agent_status?.toLowerCase() === 'inoperative') {
                // Query for agents who don't have any accounts in the date range
                sql = `
                SELECT DISTINCT
                    b.name AS branch,
                    CONCAT('BCCS-', ag.code_no, ' : ', m.name, ' [ ', IFNULL(m.FatherName, ''), ' ]') AS \`code/member\`,
                    m.PhoneNos AS phone_number,
                    m.CurrentAddress,
                    ag.id,
                    (
                        SELECT DATE_FORMAT(MAX(created_at), '%d-%m-%Y')
                        FROM accounts
                        WHERE agent_id = ag.id
                    ) as last_Account_created,
                    c.name cadre,
                    'InOperative' as status,
                    ag.added_by
                FROM 
                    agents ag
                JOIN 
                    members m ON m.id = ag.member_id
                JOIN 
                    accounts saving_Acc ON saving_Acc.id = ag.account_id
                JOIN 
                    branches b ON b.id = saving_Acc.branch_id
                JOIN 
                    cadres c ON c.id = ag.cadre_id    
                WHERE 
                    NOT EXISTS (
                        SELECT 1 
                        FROM accounts acc 
                        WHERE acc.agent_id = ag.id 
                        AND acc.created_at BETWEEN '${from_date}' AND '${to_date}'
                    )
                    ${accountConditions}
                ORDER BY 
                    b.name, ag.code_no
                `;
            } else {
                // Query for all agents with their status
                sql = `
                SELECT DISTINCT
                    b.name AS branch,
                    CONCAT('BCCS-', ag.code_no, ' : ', m.name, ' [ ', IFNULL(m.FatherName, ''), ' ]') AS \`code/member\`,
                    m.father_name,
                    m.PhoneNos AS phone_number,
                    m.CurrentAddress,
                    ag.id,
                    c.name cadre,
                    CASE 
                        WHEN EXISTS (
                            SELECT 1 
                            FROM accounts acc 
                            WHERE acc.agent_id = ag.id 
                            AND acc.created_at BETWEEN '${from_date}' AND '${to_date}'
                        ) THEN 'Operative'
                        ELSE 'Inoperative'
                    END as status,
                    ag.added_by
                FROM 
                    agents ag
                JOIN 
                    members m ON m.id = ag.member_id
                JOIN 
                    branches b ON b.id = ag.branch_id
                JOIN 
                    cadres c ON c.id = ag.cadre_id    
                WHERE 1=1
                    ${accountConditions}
                ORDER BY 
                    b.name, ag.code_no
                `;
            }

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
