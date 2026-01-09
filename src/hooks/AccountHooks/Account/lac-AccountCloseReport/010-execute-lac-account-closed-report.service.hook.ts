import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { UserDTO } from '../../../../dto/user-token.dto';
import { QueryTypes, Transaction } from 'sequelize';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from 'src/models/Member';
import Agent from 'src/models/Agent';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACAccountClosedReportReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(Account) private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        const legal_status = previousData.fetchOptions['legal_status'];
        console.log('account_type', account_type);
        const conditions = [];
        if (account_type != 'All') {
            conditions.push(`a.account_type = '${account_type}'`);
        }

        if (legal_status === 'All') {
            conditions.push(
                `(a.is_in_legal = true OR a.is_in_arbitration = true OR a.is_given_for_legal_process = true) `,
            );
        } else {
            switch (legal_status) {
                case 'is_in_legal':
                    conditions.push(
                        `a.is_in_legal = true 
                         `,
                    );
                    break;
                case 'is_in_arbitration':
                    conditions.push(
                        `(a.is_in_arbitration = TRUE OR a.is_in_arbitration IS NOT NULL)
                         `,
                    );

                    break;
                case 'is_in_legal_process':
                    conditions.push(
                        ` 
                         a.is_in_legal = false  
                            AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL) 
                            AND 
                            a.is_given_for_legal_process = true
                         
                         `,
                    );
                    break;
            }
        }

        const accountConditions =
            conditions.length > 0 ? ` AND ${conditions.join(' AND ')}` : '';

        const sql = `
                SELECT
                    a.id,
                    a.AccountNumber,
                    COALESCE(CONCAT(m.name, ' [', m.member_no, ']'), 'No Member') AS member_name,
                    m.fathername As father_name,
                    m.PhoneNos,
                    a.created_at,
                    -- a.updated_at AS closed_date,
                    -- a.inactive_date AS inactive_date,
                    -- a.legal_case_finalised_on,
                    -- Use COALESCE to get the prioritized date
                    COALESCE(a.inactive_date, a.legal_case_finalised_on, a.updated_at) AS close_date,
                    a.ActiveStatus,
                    a.MaturedStatus,
                    COALESCE(m.PanNo, 'N/A') AS PanNo,
                    CONCAT(
                        'BCCSAG ',  -- Prefix added here
                        ag.code_no, ' ',
                        (SELECT name FROM members WHERE members.id = ag.member_id), ' [',
                        (SELECT member_no FROM members WHERE members.id = ag.member_id), '] :: ',
                        (SELECT CurrentAddress FROM members WHERE members.id = ag.member_id)
                    ) AS agent,
                    (a.CurrentBalanceCr - a.CurrentBalanceDr) As balance,
                    -- Memorandum Balance calculation (optimized with LEFT JOIN)
                    COALESCE((COALESCE(mt.total_dr, 0) - COALESCE(mt.total_cr, 0)), 0) AS memorandumBalance,
                    -- Fetching latest court and advocate details
                    (SELECT lc.court FROM account_legal_case lc WHERE lc.account_id = a.id ORDER BY lc.id DESC LIMIT 1) AS court_name,
                    (SELECT lc.advocate FROM account_legal_case lc WHERE lc.account_id = a.id ORDER BY lc.id DESC LIMIT 1) AS advocate,
                     -- Vehicle Number and Submission Date from documents_submitted where document_id = 9
                    COALESCE(ds.Description, 'N/A') AS vehicle_no,
                    ds.submitted_on AS submission_date
                FROM
                    accounts AS a
                LEFT JOIN agents ag ON ag.id = a.agent_id
                LEFT JOIN members m ON m.id = a.member_id
                LEFT JOIN documents_submitted ds ON ds.accounts_id = a.id AND ds.documents_id = 9
                LEFT JOIN (
                    SELECT 
                        account_id,
                        SUM(amountCr) as total_cr,
                        SUM(amountDr) as total_dr
                    FROM memorandum_transactionsrow
                    GROUP BY account_id
                ) mt ON mt.account_id = a.id
                WHERE
                    (
                        (a.inactive_date IS NOT NULL AND a.inactive_date BETWEEN '${from_date}' AND '${to_date}')
                        OR
                        (a.inactive_date IS NULL AND a.is_legal_case_finalised IS NOT NULL AND a.is_legal_case_finalised = TRUE
                        AND a.legal_case_finalised_on BETWEEN '${from_date}' AND '${to_date}')
                        OR
                        (a.inactive_date IS NULL AND a.updated_at BETWEEN '${from_date}' AND '${to_date}')
                    )
                    AND a.ActiveStatus = false
                    ${accountConditions}
                    AND a.DefaultAC = 0
                    AND (a.CurrentBalanceCr - a.CurrentBalanceDr) = 0
                ORDER BY 
                    a.updated_at DESC, a.AccountNumber
            `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
            // totalBalance,
        };

        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
