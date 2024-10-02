import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class LACDepositAccountPremiumReceivedReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData', previousData.fetchOptions);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const without_agent = previousData.fetchOptions['without_agent'];
        const account_type = previousData.fetchOptions['account_type'];
        const agent_id = previousData.fetchOptions['agent_id'];
        const branch_id = previousData.fetchOptions['branch_id'];
        console.log('Agent', account_type);
        // throw new Error('aegnt collection not found');
        let accountTransactionType: { [key: string]: number };

        if (!account_type) {
            accountTransactionType = {
                Recurring: 10,
                DDS: 20,
            };
        } else if (account_type === 'Recurring') {
            accountTransactionType = {
                Recurring: 10,
            };
        } else if (account_type === 'DDS') {
            accountTransactionType = {
                DDS: 20,
            };
        }

        let accountConditions = `
            ${account_type ? `AND a.account_type = '${account_type}'` : ''}
            AND a.account_type != 'Default'
        `;

        if (branch_id) accountConditions += ` AND a.branch_id = ${branch_id}`;
        if (agent_id) {
            accountConditions += ` AND a.agent_id = ${agent_id}`;
        } else if (without_agent) {
            accountConditions += ` AND a.agent_id IS NULL`;
        }

        const sql = `
            SELECT
                a.AccountNumber,
                m.name AS member_name,
                m.PhoneNos AS phone_no,
                m.PanNo AS pan_no,
                m.FatherName,
                m.CurrentAddress,
                m.landmark,
                (SELECT COUNT(*) FROM premiums p WHERE p.account_id = a.id AND p.DueDate < '${to_date}' AND (p.PaidOn IS NULL OR p.PaidOn >= '${to_date}')) AS due_premium_count,
                tr.amountCr AS amount_deposit,
                tr.transaction_reference_type AS mode,
                ag_m.name AS agent_name,
                ag.AccountNumber AS agent_AccountNumber,
                tr.created_at,
                COALESCE(tr.Narration, t.Narration) AS Narration,
                JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                (SELECT p.PaidOn FROM premiums p WHERE p.account_id = a.id AND p.PaidOn IS NOT NULL ORDER BY p.id DESC LIMIT 1) AS last_paid_on
            FROM
                transaction_row tr
            LEFT JOIN accounts a ON tr.account_id = a.id
            LEFT JOIN transactions t ON tr.transaction_id = t.id
            LEFT JOIN members m ON a.member_id = m.id
            LEFT JOIN agents ag ON a.agent_id = ag.id
            LEFT JOIN members ag_m ON ag.member_id = ag_m.id
            WHERE
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                AND tr.transaction_type_id IN (10, 20)
                AND tr.amountCr > 0
                ${accountConditions}
            
            ORDER BY
                a.id DESC, tr.created_at DESC
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });
        // Calculate the total deposit amount
        const totalDepositAmount = data.reduce(
            (sum, row: any) => sum + parseFloat(row.amount_deposit || 0),
            0,
        );

        return {
            count: data.length,
            rows: data,
            totalDepositAmount: totalDepositAmount,
        };
        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
