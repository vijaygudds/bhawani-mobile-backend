import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';
import { TDS_ON_COMMISSION } from 'src/dto/constants';

@Injectable()
export class LACTDSEntryReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log(previousData.user.workingDate);

        try {
            const from_date = previousData.fetchOptions['from_date'];
            const to_date =
                previousData.fetchOptions['to_date'].toString() + ' 23:59:59';
            const agent_id = previousData.fetchOptions['agent_id'];
            const account_id = previousData.fetchOptions['account_id'];
            const member_id = previousData.fetchOptions['member_id'];
            // const dealer_id = previousData.fetchOptions['dealer_id'];
            // const supplier_id = previousData.fetchOptions['supplier_id'];

            const conditions = [];

            if (agent_id) {
                conditions.push(`at.agent_id = ${agent_id}`);
            }
            if (member_id) {
                conditions.push(`at.member_id = ${member_id}`);
            }
            if (account_id) {
                conditions.push(`at.account_id = ${account_id}`);
            }

            const conditionString = conditions.length
                ? `AND ${conditions.join(' AND ')}`
                : '';

            const sql = `
                SELECT 
                    b.name AS branch,
                    ag.code_no,
                    at.agent_id,
                    at.account_id,
                    m.name AS member_name,
                    s.name AS supplier_name,
                    s.pan_no AS supplier_pan,
                    at_acc_m.name AS saving_name,
                    at_acc_m.PanNO AS saving_pan,
                    at_acc.pan_no AS ledger_pan,
                    acc_branch.name AS account_branch,
                    at_acc.AccountNumber AS ledger_AccountNumber,
                    m.PanNo AS pan_no,
                    SUM(CASE WHEN at.created_at BETWEEN '${from_date}' AND '${to_date}' THEN at.total_commission ELSE 0 END) AS total_commission,
                    SUM(CASE WHEN at.created_at BETWEEN '${from_date}' AND '${to_date}' THEN at.tds ELSE 0 END) AS total_tds
                FROM 
                    agent_tds AS at
                LEFT JOIN agents ag ON ag.id = at.agent_id
                LEFT JOIN accounts at_acc ON at_acc.id = at.account_id
                LEFT JOIN branches acc_branch ON acc_branch.id = at_acc.branch_id
                LEFT JOIN members at_acc_m ON at_acc_m.id = at_acc.member_id
                LEFT JOIN supplier s ON s.id = at_acc.related_type_id
                LEFT JOIN accounts a ON a.id = ag.account_id
                LEFT JOIN branches b ON b.id = a.branch_id
                LEFT JOIN members m ON ag.member_id = m.id
                WHERE 
                    at.created_at BETWEEN '${from_date}' AND '${to_date}'
                    ${conditionString}
                GROUP BY 
                    at.agent_id, at.account_id
                ORDER BY 
                    at_acc.pan_no,m.PanNo DESC  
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
