import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import Document from 'src/models/Document';

@Injectable()
export class LACTeleCallerPerFormanceReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(Document)
        private docModel: typeof Document,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        try {
            console.log('previousData', previousData.fetchOptions);

            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            const telecaller_id = previousData.fetchOptions['telecaller_id'];
            const documentIds = previousData.fetchOptions['documents'];

            const documents = await this.docModel.findAll({
                where: {
                    id: { [Op.in]: documentIds },
                },

                transaction,
            });
            console.log('document', documents);

            // Create conditions for SQL query
            // Create conditions for SQL query
            const conditions = [];

            // if (telecaller_id) {
            //     conditions.push(`tele_asso.telecaller_id = ${telecaller_id}`);
            // }
            // const allTransactiontype = [
            //     18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,
            //     86, 87,
            // ];
            let documentFields = '';
            if (documents.length > 0) {
                documentFields = documents
                    .map((doc) => {
                        const { id, name } = doc;
                        return `,
                        (SELECT subdoc.Description FROM documents_submitted AS subdoc 
                         LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id 
                         WHERE subdoc.accounts_id = a.id 
                         AND doc.id = ${id}) AS "${name.replace(/"/g, '""')}"`;
                    })
                    .join('');
            }

            const sql = `
                SELECT 
                    t.name AS teleCaller_name,
                    a.AccountNumber,
                    a.created_at AS account_opening_date,
                    CONCAT(m.name, ' [', m.FatherName, ']') AS account_holder,
                    m.PhoneNos,
                    tele_asso.from_date AS from_date,
                    tele_asso.final_to_date AS to_date,
                    tele_asso.telecaller_id,
                    -- t.id AS telecaller_id,
                    a.id AS account_id,
                    -- a.telecaller_id AS telecaller_id,
                    
                    (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) AS emi_amount,
                    -- Overdue Premium Before
                    (SELECT COUNT(*) FROM premiums p 
                    WHERE p.account_id = a.id 
                    AND p.DueDate < '${from_date}'
                    AND (p.PaidOn IS NULL OR p.PaidOn >= '${from_date}')
                    ) AS overdue_premium_before,
                    
                    -- paid emi between from date and to date
                    (SELECT COUNT(*) FROM premiums p 
                    WHERE p.account_id = a.id 
                    -- AND p.DueDate < '${from_date}'
                    AND p.PaidOn BETWEEN '${from_date}' AND '${to_date}'
                    ) AS paid_emi_from_Date_range,
                    COALESCE(
                        (SELECT SUM(Amount) 
                        FROM premiums AS ppra 
                        WHERE ppra.account_id = a.id 
                            AND ppra.PaidOn BETWEEN '${from_date}' AND '${to_date}'
                        ), 0
                        ) AS total_amount_paid_emi_from_Date_range,
                    -- Loan Amount Deposit
                    (SELECT SUM(tr.amountCr) 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.transaction_type_id IN (18,99)
                    -- AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND tr.created_at BETWEEN DATE(tele_asso.from_date) AND COALESCE(CONCAT(DATE(tele_asso.final_to_date), ' 23:59:59'), '${to_date}')
                    ) AS loan_amount_deposit,

                    -- Penalty Amount Deposit
                    (SELECT SUM(tr.amountCr) 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.transaction_type_id IN (52,97)
                    -- AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND tr.created_at BETWEEN DATE(tele_asso.from_date) AND COALESCE(CONCAT(DATE(tele_asso.final_to_date), ' 23:59:59'), '${to_date}')
                    ) AS penalty_amount_deposit,

                    -- Other Amount Deposit
                    (SELECT SUM(tr.amountCr) 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.transaction_type_id IN (66, 65, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 87,102)
                   -- AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND tr.created_at BETWEEN DATE(tele_asso.from_date) AND COALESCE(CONCAT(DATE(tele_asso.final_to_date), ' 23:59:59'), '${to_date}')
                    ) AS other_amount_deposit,

                    -- Total Amount
                    (SELECT SUM(tr.amountCr) 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.transaction_type_id IN (18, 52,97, 66, 65, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 87,99,102)
                   -- AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND tr.created_at BETWEEN DATE(tele_asso.from_date) AND COALESCE(CONCAT(DATE(tele_asso.final_to_date), ' 23:59:59'), '${to_date}')
                    ) AS total_amount,

                    -- Latest transaction_created_date where amount > 0
                    (SELECT tr.created_at 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.amountCr > 0
                    ORDER BY tr.created_at DESC
                    LIMIT 1
                    ) AS transaction_created_date
                    ${documentFields}

                FROM 
                    telecaller_account_history tele_asso
                    LEFT JOIN telecaller t ON t.id = tele_asso.telecaller_id
                    LEFT JOIN accounts a ON a.id = tele_asso.account_id 
                    LEFT JOIN members m ON m.id = a.member_id 
                WHERE 
                    (tele_asso.final_to_date IS NULL OR tele_asso.final_to_date >= '${from_date}')
                    AND tele_asso.from_date <= '${to_date}'  
                    ${
                        telecaller_id
                            ? `AND tele_asso.telecaller_id = ${telecaller_id}`
                            : ''
                    }
                GROUP BY a.id
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });
            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(total_amount_paid_emi_from_Date_range AS DECIMAL(15,2)), 0)) AS SUM_total_amount_paid_emi_from_Date_range,
                        SUM(COALESCE(CAST(loan_amount_deposit AS DECIMAL(15,2)), 0)) AS total_loan_amount_deposit,
                        SUM(COALESCE(CAST(penalty_amount_deposit AS DECIMAL(15,2)), 0)) AS total_penalty_amount_deposit,
                        SUM(COALESCE(CAST(other_amount_deposit AS DECIMAL(15,2)), 0)) AS total_other_amount_deposit,
                        SUM(COALESCE(CAST(total_amount AS DECIMAL(15,2)), 0)) AS sum_total_amount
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
