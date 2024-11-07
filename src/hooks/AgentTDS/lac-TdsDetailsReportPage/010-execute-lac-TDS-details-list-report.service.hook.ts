import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { TDS_ON_COMMISSION } from 'src/dto/constants';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACTDSDetailsListReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log(previousData.user.workingDate);
        console.log('previousData', previousData.fetchOptions);
        // throw new Error('previousData');
        try {
            const account_id = previousData.fetchOptions['account_id'];
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            const financialYearStartDate = new MyDate(
                previousData.user.workingDate
                    .getFinancialYear('start')
                    .toString(),
            );
            const report_type = previousData.fetchOptions['report_type'];
            const agent_criteria = previousData.fetchOptions['agent_criteria'];

            // let groupBy = '';
            let additionalWhere = '';
            let havingClause = '';
            console.log('report_type: ' + report_type);
            switch (report_type) {
                case 'Agent':
                    // groupBy = 'at.agent_id';
                    additionalWhere = `at.created_at BETWEEN '${financialYearStartDate}' AND '${to_date}' AND at.agent_id IS NOT NULL`;
                    // Apply agent_criteria only for 'Agent' report type
                    // if (agent_criteria !== 'All') {
                    //     if (agent_criteria === 'Above 15000') {
                    //         havingClause = `HAVING agent_case_total_commission >= ${TDS_ON_COMMISSION}`;
                    //     } else {
                    //         havingClause = `HAVING agent_case_total_commission <= ${TDS_ON_COMMISSION}`;
                    //     }
                    // }
                    break;
                case 'Salary':
                    // groupBy = 'at_acc.id';
                    additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND at_acc.scheme_name = "TDS" AND at.tds_for = 'Salary' `;
                    break;
                case 'Member/Staff':
                    // groupBy = 'at_acc.id';
                    additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND  at.tds_for IN ('Member') `;
                    break;
                case 'Supplier':
                    // groupBy = 's.id';
                    additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND s.id IS NOT NULL`;
                    break;
                case 'Dealer':
                    // Assuming dealers are a type of account or have a separate table
                    // groupBy = 'at_acc.id';
                    // additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND at_acc.scheme_name = "DEALER PROVISION"`;
                    additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND (at_acc.scheme_name IN ('Provision','DEALER PROVISION') OR at.tds_for = 'Dealer')`;
                    break;
                case 'Professional':
                    // Assuming dealers are a type of account or have a separate table
                    // groupBy = 'at_acc.id';
                    additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND (at_acc.scheme_name = "Sundry Creditor" AND at_acc.related_type_id IS NULL  OR at.tds_for = 'Professional')`;
                    break;
                case 'Rent':
                    // Assuming dealers are a type of account or have a separate table
                    // groupBy = 'at_acc.id';
                    additionalWhere = `at.created_at BETWEEN '${from_date}' AND '${to_date}' AND at.agent_id IS NULL AND at.account_id IS NOT NULL AND at.tds_for = 'Rent' `;
                    break;
                default:
                    throw new Error('Invalid report type');
            }
            if (account_id) {
                additionalWhere += ` AND at.account_id = '${account_id}'`;
            }
            const sql = `
                SELECT 
                    related_branch.name AS branch,
                   -- ag.code_no,
                   -- at.agent_id,
                   -- at.account_id,
                   at.id AS tds_id,
                    m.name AS member_name,
                    s.name AS supplier_name,
                    s.pan_no AS supplier_pan,
                    at_acc_m.name AS saving_name,
                    at_acc_m.PanNO AS saving_pan,
                    at_acc.pan_no AS ledger_pan,
                    acc_branch.name AS account_branch,
                    at_acc.AccountNumber AS ledger_AccountNumber,
                    m.PanNo AS pan_no,
                   -- SUM(CASE WHEN at.created_at BETWEEN '${from_date}' AND '${to_date}' THEN at.total_commission ELSE 0 END) AS total_commission,
                  --  SUM(CASE WHEN at.created_at BETWEEN '${financialYearStartDate}' AND '${to_date}' THEN at.total_commission ELSE 0 END) AS agent_case_total_commission,
                    SUM(CASE WHEN at.created_at BETWEEN '${from_date}' AND '${to_date}' THEN at.tds ELSE 0 END) AS total_tds
                FROM 
                    agent_tds AS at
                LEFT JOIN agents ag ON ag.id = at.agent_id
                LEFT JOIN accounts at_acc ON at_acc.id = at.account_id
                LEFT JOIN members at_acc_m ON at_acc_m.id = at_acc.member_id
                LEFT JOIN branches acc_branch ON acc_branch.id = at_acc.branch_id
                LEFT JOIN accounts related_acc ON related_acc.id = at.related_account_id
                LEFT JOIN members related_acc_m ON related_acc_m.id = related_acc.member_id
                LEFT JOIN supplier s ON s.id = at_acc.related_type_id
                LEFT JOIN accounts a ON a.id = ag.account_id
                LEFT JOIN branches b ON b.id = a.branch_id
                LEFT JOIN branches related_branch ON related_branch.id = at.related_branch_id
                LEFT JOIN members m ON ag.member_id = m.id
                 WHERE 
                    ${additionalWhere}
                GROUP BY 
                    at.related_branch_id    
                ${havingClause}    
                ORDER BY 
                    at_acc.pan_no, m.PanNo DESC  
                  
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            const sumSql = `
                    SELECT 
                       -- SUM(COALESCE(CAST(total_commission AS DECIMAL(15,2)), 0)) AS total_commission_sum,
                       -- SUM(COALESCE(CAST(agent_case_total_commission AS DECIMAL(15,2)), 0)) AS agent_case_total_commission_sum,
                        SUM(COALESCE(CAST(total_tds AS DECIMAL(15,2)), 0)) AS total_tds_sum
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
