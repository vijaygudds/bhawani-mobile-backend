import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';

import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import Document from 'src/models/Document';

@Injectable()
export class LACRoPerFormanceReport extends BaseHook {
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
            const ro_id = previousData.fetchOptions['ro_id'];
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

            if (ro_id) {
                conditions.push(`ro_asso.mo_id = ${ro_id}`);
            }
            // const allTransactiontype = [
            //     18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,
            //     86, 87,
            // ];
            let documentFields = '';
            let documentSubmissionFields = '';
            if (documents.length > 0) {
                documentFields = documents
                    .map((doc) => {
                        const { id, name } = doc;
                        return `,
                        (SELECT subdoc.Description FROM documents_submitted AS subdoc 
                         LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id 
                         WHERE subdoc.accounts_id = a.id 
                         AND doc.id = ${id} ORDER BY subdoc.id DESC LIMIT 1) AS "${name.replace(
                             /"/g,
                             '""',
                         )}"`;
                    })
                    .join('');
            }
            if (documents.length > 0) {
                documentSubmissionFields = documents
                    .map((doc) => {
                        const { id, name } = doc;
                        return `,
                        (SELECT subdoc.submitted_on FROM documents_submitted AS subdoc 
                         LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id 
                         WHERE subdoc.accounts_id = a.id 
                         AND doc.id = ${id} ORDER BY subdoc.id DESC LIMIT 1) AS "${name.replace(
                             /"/g,
                             '""',
                         )}_submitted_on"`;
                    })
                    .join('');
            }

            const sql = `
                SELECT 
                    ro_asso.id AS ro_asso_id,
                    m.id AS mo_id,
                    a.mo_id AS ro_id,
                    m.name AS ro_name,
                    a.AccountNumber,
                    CONCAT(member.name, ' [', member.FatherName, ']') AS account_holder,
                    member.PhoneNos AS phone_no,
                    ro_asso.type AS account_status,
                    a.id AS account_id,
                    a.created_at AS account_opening_date,
                    
                    ro_asso.from_date AS from_date,
                    ro_asso._to_date AS to_date,
                    
                    -- Overdue Premium Before
                    (SELECT COUNT(*) FROM premiums p 
                    WHERE p.account_id = a.id 
                    AND p.DueDate < '${from_date}'
                    AND (p.PaidOn IS NULL OR p.PaidOn >= '${from_date}')
                    ) AS overdue_premium_before,
                    
                    -- Loan Amount Deposit
                    COALESCE(
                    (SELECT SUM(tr.amountCr) 
                        FROM transaction_row tr 
                        WHERE tr.account_id = a.id 
                        AND tr.transaction_type_id IN (18,99)
                        AND tr.created_at BETWEEN DATE(ro_asso.from_date) AND COALESCE(CONCAT(DATE(ro_asso._to_date), ' 23:59:59'), '${to_date}')
                    ), 0
                    ) AS loan_amount_deposit,
                    
                    -- Penalty Amount Deposit
                    COALESCE(
                    (SELECT SUM(tr.amountCr) 
                        FROM transaction_row tr 
                        WHERE tr.account_id = a.id 
                        AND tr.transaction_type_id IN ( 52,97)
                        AND tr.created_at BETWEEN DATE(ro_asso.from_date) AND COALESCE(CONCAT(DATE(ro_asso._to_date), ' 23:59:59'), '${to_date}')
                    ), 0
                    ) AS penalty_amount_deposit,
                    
                    -- Other Amount Deposit
                    COALESCE(
                    (SELECT SUM(tr.amountCr) 
                        FROM transaction_row tr 
                        WHERE tr.account_id = a.id 
                        AND tr.transaction_type_id IN (66, 65, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 87,94,92,102)
                        AND tr.created_at BETWEEN DATE(ro_asso.from_date) AND COALESCE(CONCAT(DATE(ro_asso._to_date), ' 23:59:59'), '${to_date}')
                    ), 0
                    ) AS other_amount_deposit,
                    
                    -- Total Amount
                    COALESCE(
                    (SELECT SUM(tr.amountCr) 
                        FROM transaction_row tr 
                        WHERE tr.account_id = a.id 
                        AND tr.transaction_type_id IN (18, 52,97, 66, 65, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 87,94,92,99,97,102)
                        AND tr.created_at BETWEEN DATE(ro_asso.from_date) AND COALESCE(CONCAT(DATE(ro_asso._to_date), ' 23:59:59'), '${to_date}')
                    ), 0
                    ) AS total_amount, 

                    -- Latest transaction_created_date where amount > 0
                    (SELECT tr.created_at 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.amountCr > 0
                    ORDER BY tr.created_at DESC
                    LIMIT 1
                    ) AS transaction_created_date,
                    (SELECT
                    CASE 
                        WHEN a.bike_surrendered_on BETWEEN '${from_date}' AND '${to_date}' 
                        THEN a.bike_surrendered_by 
                        ELSE NULL 
                    END) AS bike_surrendered_by,
                    (SELECT
                    CASE 
                        WHEN a.bike_surrendered_on BETWEEN '${from_date}' AND '${to_date}' 
                        THEN a.bike_surrendered_on 
                        ELSE NULL 
                    END) AS bike_surrendered_on
                    
                    
                    -- (SELECT subdoc.submitted_on FROM documents_submitted AS subdoc 
                    --      LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id 
                    --      WHERE subdoc.accounts_id = a.id 
                    --      AND doc.id = 43) AS bike_surrendered,
-- 
                    -- (SELECT subdoc.Description FROM documents_submitted AS subdoc 
                    --      LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id 
                    --      WHERE subdoc.accounts_id = a.id 
                    --      AND doc.id = 43) AS bike_surrendered_On,
                    ${documentSubmissionFields}
                    ${documentFields}

                FROM 
                    mo_account_association ro_asso
                    LEFT JOIN mos m ON m.id = ro_asso.mo_id
                    LEFT JOIN accounts a ON a.id = ro_asso.account_id 
                    LEFT JOIN members member ON member.id = a.member_id 
                  --  LEFT JOIN transaction_row tr ON tr.account_id = a.id
                WHERE 
                  -- a.id = 351399 AND
                    (ro_asso._to_date IS NULL OR ro_asso._to_date >= '${from_date}')
                    AND ro_asso.from_date <= '${to_date}'  
                   -- ${ro_id ? `AND a.mo_id = ${ro_id}` : ''}
                   ${ro_id ? `AND ro_asso.mo_id = ${ro_id}` : ''}
                ORDER BY 
                    ro_asso.id DESC
                    -- FROM 
                   -- GROUP BY a.id    
                --     accounts a
                --     LEFT JOIN members member ON member.id = a.member_id 
                --     LEFT JOIN mos m ON m.id = a.mo_id
                --     JOIN (
                --         SELECT ro_asso.*
                --         FROM mo_account_association ro_asso
                --         WHERE 
                --             (ro_asso._to_date IS NULL OR ro_asso._to_date >= '${from_date}')
                --             AND ro_asso.from_date <= '${to_date}'  
                --             ${ro_id ? `AND ro_asso.mo_id = ${ro_id}` : ''}
                --             AND ro_asso.id = (
                --                 SELECT MAX(id) 
                --                 FROM mo_account_association 
                --                 WHERE account_id = ro_asso.account_id
                --                 AND (ro_asso._to_date IS NULL OR ro_asso._to_date >= '${from_date}')
                --                 AND ro_asso.from_date <= '${to_date}'
                --             )
                --     ) AS last_ro_asso ON last_ro_asso.account_id = a.id
                -- WHERE 
                --     a.mo_id = ${ro_id ? ro_id : 'a.mo_id'}
                --     
                    `;
            // GROUP BY
            //     a.id, last_ro_asso.id
            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            const sumSql = `
                    SELECT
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
