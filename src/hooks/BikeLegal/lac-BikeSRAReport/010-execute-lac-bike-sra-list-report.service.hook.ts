import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import Document from 'src/models/Document';

@Injectable()
export class LACBikeSRAList extends BaseHook {
    constructor(
        @InjectModel(Document)
        private docModel: typeof Document,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        try {
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const type = previousData.fetchOptions['type'];
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            const documentIds = previousData.fetchOptions['documents'];

            console.log('Sell Notice due', previousData.fetchOptions);
            const documents = await this.docModel.findAll({
                where: {
                    id: { [Op.in]: documentIds },
                },
                transaction,
            });

            const conditions = [];

            switch (type) {
                case 'surrender':
                    conditions.push(
                        `a.bike_surrendered_on >= :from_date AND a.bike_surrendered_on <= :to_date`,
                    );
                    break;
                case 'returned':
                    conditions.push(
                        `a.bike_returned_on >= :from_date AND a.bike_returned_on <= :to_date`,
                    );
                    break;
                case 'auctioned':
                    conditions.push(
                        `a.bike_auctioned_on >= :from_date AND a.bike_auctioned_on <= :to_date`,
                    );
                    break;
            }

            const otherChanges = '13, 46, 39';

            // Generate SQL fields based on document names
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

            // SQL query to fetch required data
            const sql = `
                SELECT 
                    a.AccountNumber,
                    m.name AS member_name,
                    m.FatherName,
                    m.PhoneNos,
                    m.CurrentAddress,
                    (SELECT name FROM dealers WHERE id = a.dealer_id) AS Dealer,
                    a.Amount AS loan_amount,
                    a.bike_surrendered_on,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id) AS no_of_emi,
                    (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) AS emi_amount,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) AS due_premium_count,
                    (SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) AS due_premium_amount,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < :to_date) AS paid_premium_count,
                    (SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < :to_date) AS paid_premium_amount,
                    COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) AS due_penalty,
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0) AS received_penalty,
                    (COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) - 
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0)) AS remaining_penalty,
                    COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id IN (${otherChanges})), 0) AS other_charges,
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id), 0) - ((SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) * (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) + COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND created_at < :to_date), 0)) AS other_received,
                    COALESCE(
                                (
                                    COALESCE(
                                        (SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id IN (${otherChanges})), 
                                        0
                                    ) 
                                    - 
                                    (
                                        COALESCE(
                                            (SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id), 
                                            0
                                        ) 
                                        - 
                                        (
                                            (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) 
                                            * 
                                            (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) 
                                            + 
                                            COALESCE(
                                                (SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND created_at < :to_date), 
                                                0
                                            )
                                        )
                                    )
                                ), 
                                0
                            ) AS other_charge_due,  
                       -- (SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) AS due_premium_amount,
        (
            (SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) + 
            (COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) - 
            COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0)) +
            COALESCE(
                        (
                            COALESCE(
                                (SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id IN (${otherChanges})), 
                                0
                            ) 
                            - 
                            (
                                COALESCE(
                                    (SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id), 
                                    0
                                ) 
                                - 
                                (
                                    (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) 
                                    * 
                                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) 
                                    + 
                                    COALESCE(
                                        (SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND created_at < :to_date), 
                                        0
                                    )
                                )
                            )
                        ), 
                        0
                    )
                ) AS total_due,                     
                    a.created_at
                    ${documentFields}
                FROM 
                    accounts AS a
                JOIN 
                    members AS m ON a.member_id = m.id
                WHERE 
                    a.DefaultAC = false 
                    AND a.scheme_type = 'Loan' 
                    ${
                        conditions.length > 0
                            ? 'AND ' + conditions.join(' AND ')
                            : ''
                    }
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
            });
            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(due_premium_amount AS DECIMAL(15,2)), 0)) AS total_due_premium_amount,
                        SUM(COALESCE(CAST(paid_premium_amount AS DECIMAL(15,2)), 0)) AS total_paid_premium_amount,
                        SUM(COALESCE(CAST(due_penalty AS DECIMAL(15,2)), 0)) AS total_due_penalty,
                        SUM(COALESCE(CAST(received_penalty AS DECIMAL(15,2)), 0)) AS total_received_penalty,
                        SUM(COALESCE(CAST(remaining_penalty AS DECIMAL(15,2)), 0)) AS total_remaining_penalty,
                        SUM(COALESCE(CAST(other_charges AS DECIMAL(15,2)), 0)) AS total_other_charges,
                        SUM(COALESCE(CAST(other_received AS DECIMAL(15,2)), 0)) AS total_other_received,
                        SUM(COALESCE(CAST(other_charge_due AS DECIMAL(15,2)), 0)) AS total_other_charge_due,
                        SUM(COALESCE(CAST(total_due AS DECIMAL(15,2)), 0)) AS total_due_sum
                    FROM (
                        ${sql}
                    ) AS subquery;
                `;

            const totals = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
                replacements: { from_date, to_date },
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
