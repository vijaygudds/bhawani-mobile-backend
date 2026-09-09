import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACLoanAccountPremiumReceivedReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData', previousData.fetchOptions);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const dealer_id = previousData.fetchOptions['dealer_id'];
        const transaction_type = previousData.fetchOptions['transaction_type'];
        // throw new Error('aegnt collection not found');

        const loanAccountTypes = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'ACCOUNT_TYPE' },
        });

        console.log('loan type', account_type);
        const emiTransactiontype = 18;
        const penaltyTransactiontype = 52;
        const gstTransactiontype = [
            66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87, 13,
            92, 93, 94, 95,
        ];
        const jv = 13;
        const timeOver = 92;
        const preCloser = 93;
        const otherAmount = 94;
        const discount = 95;
        let filedType = [];
        if (account_type === 'All') {
            filedType = loanAccountTypes.flatMap((config) => {
                if (Array.isArray(config.config_value)) {
                    return config.config_value.map(
                        (item: { value: string }) => item.value,
                    );
                } else {
                    console.error(
                        'config_value is not an array:',
                        config.config_value,
                    );
                    return [];
                }
            });
            console.log('All', filedType);
        } else if (typeof account_type === 'string') {
            filedType = [account_type];
            console.log('string', filedType);
        }

        const conditions = [];

        if (dealer_id) {
            conditions.push(`a.dealer_id = ${dealer_id}`);
        }
        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }
        if (transaction_type === 'EMI') {
            conditions.push(`tr.transaction_type_id IN (18,99)`);
        } else if (transaction_type === 'Penalty') {
            conditions.push(`tr.transaction_type_id IN (97,52)`);
        } else if (transaction_type === 'TimeOver') {
            conditions.push(`tr.transaction_type_id = 92`);
        } else if (transaction_type === 'PreCloser') {
            conditions.push(`tr.transaction_type_id = 93`);
        } else if (transaction_type === 'OtherAmount') {
            conditions.push(`tr.transaction_type_id = 94`);
        } else if (transaction_type === 'Discount') {
            conditions.push(`tr.transaction_type_id = 95`);
        } else if (transaction_type === 'JV') {
            conditions.push(`tr.transaction_type_id = 13`);
        } else if (transaction_type === 'GST') {
            conditions.push(
                `tr.transaction_type_id IN (66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87)`,
            );
        } else {
            conditions.push(
                `tr.transaction_type_id IN (18,52,66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87,13,92,93,94,97,99)`,
            );
        }
        if (from_date && to_date) {
            conditions.push(
                `tr.created_at BETWEEN '${from_date}' AND '${to_date}'`,
            );
        }

        if (filedType && filedType.length > 0) {
            conditions.push(`a.account_type IN ('${filedType.join("','")}')`);
        }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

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
                d.name AS dealer_name,
                tr.created_at,
                tr.narration AS Narration,
                JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                (SELECT p.PaidOn FROM premiums p WHERE p.account_id = a.id AND p.PaidOn IS NOT NULL ORDER BY p.id DESC LIMIT 1) AS last_paid_on,
                
                CASE 
                    WHEN a.is_given_for_legal_process = 1 THEN 'YES'
                    ELSE 'NO'
                    END AS inLegal
            FROM
                transaction_row tr
            LEFT JOIN accounts a ON tr.account_id = a.id
            LEFT JOIN members m ON a.member_id = m.id
            LEFT JOIN dealers d ON a.dealer_id = d.id
            WHERE
                tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                AND tr.amountCr > 0  -- ✅ Yahan add karein
                AND a.scheme_type = 'Loan'
               -- AND a.is_given_for_legal_process = false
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
