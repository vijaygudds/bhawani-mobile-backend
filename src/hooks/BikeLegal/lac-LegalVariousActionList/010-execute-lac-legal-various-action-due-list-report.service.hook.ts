import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import Document from 'src/models/Document';

@Injectable()
export class LACLegalVariousActionTypeDueListReport extends BaseHook {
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
            const to_date = previousData.user.workingDate + ' 23:59:59';
            const documentIds = previousData.fetchOptions['documents'];
            const report_type = previousData.fetchOptions['report_type'];

            const documents = await this.docModel.findAll({
                where: {
                    id: { [Op.in]: documentIds },
                },
                transaction,
            });

            const conditions = [];

            if (dealer_id) {
                console.log('Adding', dealer_id);
                conditions.push(`a.dealer_id = :dealer_id`);
            }
            // Add condition for legal_case_not_submitted_reason
            // conditions.push(`(
            //     a.legal_case_not_submitted_reason = ''
            //     OR a.legal_case_not_submitted_reason = false
            //     OR a.legal_case_not_submitted_reason IS NULL
            // )`);

            switch (report_type) {
                case 'Sell Notice Due':
                    conditions.push(
                        `a.is_in_legal = false 
                         AND a.is_in_arbitration = false 
                         AND a.bike_surrendered = true 
                         AND a.is_bike_returned = false 
                         AND a.is_bike_auctioned = false 
                         AND a.is_legal_notice_sent_for_bike_auction = false
                         AND a.bike_surrendered_on < DATE_ADD(:to_date, INTERVAL -20 DAY)

                         `,
                    );
                    break;
                case 'Cheque Action Pending':
                    conditions.push(
                        `a.ActiveStatus = true 
                         AND a.is_given_for_legal_process = true 
                         AND a.is_in_arbitration = false 
                         AND a.is_cheque_presented_in_bank = false 
                         AND a.is_legal_case_finalised = false
                         AND (
                             a.legal_case_not_submitted_reason = '' 
                             OR a.legal_case_not_submitted_reason IS NULL
                         )`,
                    );
                    break;
                case 'Cheque Action Pending (Cheque Presented)':
                    conditions.push(
                        `a.ActiveStatus = true  
                        -- AND a.is_final_recovery_notice_sent = true 
                         AND a.is_cheque_presented_in_bank = true 
                         AND a.is_cheque_returned = false 
                         AND a.is_legal_case_finalised = false
                         AND (
                             a.legal_case_not_submitted_reason = ''
                             OR a.legal_case_not_submitted_reason IS NULL
                         )`,
                    );
                    break;
                case 'Cheque Return Notice Due':
                    conditions.push(
                        `a.ActiveStatus = true  
                        -- AND a.is_final_recovery_notice_sent = true 
                         AND a.is_cheque_presented_in_bank = true 
                         AND a.is_cheque_returned = true 
                         AND a.is_notice_sent_after_cheque_returned = false 
                         AND a.is_in_legal = false
                         AND a.is_legal_case_finalised = false
                         `,
                    );
                    break;
                case 'Legal Case Submit Due':
                    conditions.push(
                        `a.ActiveStatus = true  
                       --  AND a.is_final_recovery_notice_sent = true 
                         AND a.is_cheque_presented_in_bank = true 
                         AND a.is_cheque_returned = true 
                         AND a.is_notice_sent_after_cheque_returned = true 
                         AND a.is_in_legal = false
                         AND a.is_in_arbitration = false
                         AND (
                             a.legal_case_not_submitted_reason = ''
                             OR a.legal_case_not_submitted_reason IS NULL
                         )`,
                    );
                    break;
            }

            // const bikeAndLegalCondition =
            //     '(a.is_bike_returned = true OR a.bike_surrendered = false) AND a.is_given_for_legal_process = false';
            // conditions.push(bikeAndLegalCondition);

            const otherChanges = '13, 46, 39';
            const otherReceived =
                '52, 65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84';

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

            const sql = `
                SELECT 
                    a.AccountNumber,
                    m.name AS member_name,
                    m.FatherName,
                    m.CurrentAddress,
                    m.landmark,
                    m.tehsil,
                    m.district,
                    m.PhoneNos,

                    (SELECT name FROM dealers WHERE id = a.dealer_id) AS Dealer,
                    a.bike_surrendered_on,
                    a.bike_auctioned_on,
                    a.Amount AS loan_amount,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id) AS no_of_emi,
                    (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) AS emi_amount,
                    COALESCE(a.CurrentBalanceDr - a.CurrentBalanceCr, 0) AS CurrentBalance,
                    -- (SELECT Count(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') AS due_premium_count,
                    -- (SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') AS due_premium_amount,
                    -- COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) AS due_penalty,
                    -- COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id IN (${otherChanges})), 0) AS other_charges,
                    -- COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id ), 0) AS total_cr,
                    -- (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') AS paid_premium_count,
                    -- (SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') AS paid_premium_amount,
                    -- COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0) AS received_penalty,
                    -- COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id), 0) - ((SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) * (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) + COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0)) AS other_received,
                    -- (COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) - 
                    -- COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0)) AS remaining_penalty,
                    -- COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherChanges})), 0) - 
                    -- COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id), 0) - ((SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) * (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :to_date) + COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0)) AS other_charge_due,
                    -- ((SELECT SUM(Amount) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') + COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) + COALESCE((SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') * (SELECT MAX(Amount) FROM premiums WHERE account_id = a.id), 0)) AS total_due,
                    a.final_recovery_notice_sent_on,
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
                replacements: { dealer_id, to_date },
            });

            const sumSql = `
                    SELECT
                        SUM(COALESCE(CAST(CurrentBalance AS DECIMAL(15,2)), 0)) AS total_CurrentBalance
                        -- SUM(COALESCE(CAST(emi_amount AS DECIMAL(15,2)), 0)) AS total_emi_amount,
                        -- SUM(COALESCE(CAST(due_premium_amount AS DECIMAL(15,2)), 0)) AS total_emi_due_amount,
                        -- SUM(COALESCE(CAST(due_penalty AS DECIMAL(15,2)), 0)) AS total_due_penalty,
                        -- SUM(COALESCE(CAST(other_charges AS DECIMAL(15,2)), 0)) AS total_other_charges,
                        -- SUM(COALESCE(CAST(total_cr AS DECIMAL(15,2)), 0)) AS total_cr_sum,
                        -- SUM(COALESCE(CAST(paid_premium_amount AS DECIMAL(15,2)), 0)) AS total_paid_premium_amount,
                        -- SUM(COALESCE(CAST(received_penalty AS DECIMAL(15,2)), 0)) AS total_received_penalty,
                        -- SUM(COALESCE(CAST(other_received AS DECIMAL(15,2)), 0)) AS total_other_received,
                        -- SUM(COALESCE(CAST(remaining_penalty AS DECIMAL(15,2)), 0)) AS total_remaining_penalty,
                        -- SUM(COALESCE(CAST(other_charge_due AS DECIMAL(15,2)), 0)) AS total_other_charge_due,
                        -- SUM(COALESCE(CAST(total_due AS DECIMAL(15,2)), 0)) AS total_due_sum
                    FROM (
                        ${sql}
                    ) AS subquery
                `;

            const totals = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
                replacements: { dealer_id, to_date },
            });

            return {
                count: data.length,
                rows: data,
                totals: totals[0], // return the calculated sums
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
