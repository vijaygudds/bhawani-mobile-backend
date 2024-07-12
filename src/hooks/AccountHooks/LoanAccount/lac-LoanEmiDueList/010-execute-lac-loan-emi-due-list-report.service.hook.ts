import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import AccountDocuments from 'src/models/AccountDocuments';
import Document from 'src/models/Document';

@Injectable()
export class LACLoanEmiDueListReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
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
            const account_type = previousData.fetchOptions['account_type'];
            const report_type = previousData.fetchOptions['report_type'];
            const account_id = previousData.fetchOptions['account_id'];
            const recovery_type = previousData.fetchOptions['recovery_type'];
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const to_date = `${previousData.user.workingDate} 23:59:59`;
            const documentIds = previousData.fetchOptions['documents'];

            const documents = await this.docModel.findAll({
                where: {
                    id: { [Op.in]: documentIds },
                },

                transaction,
            });
            console.log('document', documents);

            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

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
            } else if (typeof account_type === 'string') {
                filedType = [account_type];
            }
            const conditions = [];
            const filedTypeList = filedType
                .map((type) => `'${type}'`)
                .join(',');

            if (dealer_id) {
                conditions.push(`a.dealer_id = :dealer_id`);
            }
            if (account_id) {
                conditions.push(`a.id = :account_id`);
            }
            if (filedType && filedType.length > 0) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            const bikeAndLegalCondition =
                '(a.is_bike_returned = true OR a.bike_surrendered = false) AND a.is_given_for_legal_process = false';
            conditions.push(bikeAndLegalCondition);

            const otherChanges =
                '65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84,31,8,28';
            const otherReceived =
                '52, 65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84';

            switch (recovery_type) {
                case 'is_given_for_legal_process':
                    conditions.push(`a.is_given_for_legal_process = true`);
                    break;
                case 'is_in_legal':
                    conditions.push(`a.is_in_legal = true`);
                    break;
                case 'is_in_recovery':
                    conditions.push(
                        `a.is_in_legal = false AND a.is_given_for_legal_process = false`,
                    );
                    break;
                case 'is_in_arbitration':
                    conditions.push(`a.is_in_arbitration = true`);
                    break;
            }

            switch (report_type) {
                case 'All':
                    conditions.push(`
                        (
                            (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') > 0
                            OR (SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31) - (SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52) > 0
                            OR (SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherChanges})) - ((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherReceived})) - ((SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') * (SELECT MAX(Amount) FROM premiums WHERE account_id = a.id))) > 0
                            OR (SELECT SUM(amountDr) - SUM(amountCr) FROM memorandum_transactionsrow WHERE account_id = a.id) > 0
                            OR (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :to_date
                        )
                    `);
                    break;
                case 'nodues':
                    conditions.push(`
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') = 0
                        AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :to_date
                    `);
                    break;
                case 'nonstarter':
                    conditions.push(`
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') = 0
                        AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') > 0
                        AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :to_date
                    `);
                    break;
                case 'duelist':
                    conditions.push(`
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') > 0
                        AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') <= 2
                        AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :to_date
                    `);
                    break;
                case 'hardlist':
                    conditions.push(`
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') > 2
                        AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') <= 4
                        AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :to_date
                    `);
                    break;
                case 'npa':
                    conditions.push(`
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') >= 5
                        AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :to_date
                    `);
                    break;
                case 'time_collapse':
                    conditions.push(`
                        (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) < :to_date
                    `);
                    break;
                // Add other cases as needed
            }

            // Generate SQL fields based on document names
            // const documentFields = documents
            //     .map((doc) => {
            //         const { id, name } = doc;
            //         return `
            //     (SELECT subdoc.Description FROM documents_submitted AS subdoc
            //      LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id
            //      WHERE subdoc.accounts_id = a.id
            //      AND doc.id = ${id}) AS "${name.replace(/"/g, '""')}"`;
            //     })
            //     .join(',\n');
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
                    a.created_at,
                    a.maturity_date,
                    a.Amount AS loan_amount,
                    JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                    a.CurrentBalanceDr - a.CurrentBalanceCr AS CurrentBalance,
                    (SELECT MAX(amount) FROM account_legal_case WHERE account_id = a.id) AS legal_case_amount,
                    m.name AS member_name,
                    m.FatherName,
                    m.PhoneNos,
                    m.CurrentAddress,
                    m.landmark,
                    m.tehsil,
                    m.district,
                    m.city,
                    m.pin_code,
                    m.state,
                    (SELECT name FROM dealers WHERE id = a.dealer_id) AS Dealer,
                    (SELECT g.name FROM members g JOIN account_guarantors ag ON ag.member_id = g.id WHERE ag.account_id = a.id ORDER BY ag.id LIMIT 1) AS guarantor_name,
                    (SELECT g.PhoneNos FROM members g JOIN account_guarantors ag ON ag.member_id = g.id WHERE ag.account_id = a.id ORDER BY ag.id LIMIT 1) AS guarantor_phno,
                    (SELECT g.PermanentAddress FROM members g JOIN account_guarantors ag ON ag.member_id = g.id WHERE ag.account_id = a.id ORDER BY ag.id LIMIT 1) AS guarantor_address,
                    (SELECT g.FatherName FROM members g JOIN account_guarantors ag ON ag.member_id = g.id WHERE ag.account_id = a.id ORDER BY ag.id LIMIT 1) AS guarantor_father,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') AS paid_premium_count,
                    (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') AS due_premium_count,
                    (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) AS last_premium,
                    (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) AS emi_amount,
                    ((SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') * (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1)) AS Emi_due_amount,
                    COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) AS due_penalty,
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0) AS received_penalty,
                    COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) - 
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0) AS remaining_penalty,
                    COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherChanges})), 0) AS other_charges,
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherReceived})), 0) AS other_received,
                    COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherChanges})), 0) - 
                    (COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherReceived})), 0) - 
                    COALESCE((SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') * (SELECT MAX(Amount) FROM premiums WHERE account_id = a.id), 0)) AS remaining_other_amount,
                    COALESCE((SELECT SUM(amountDr) FROM memorandum_transactionsrow WHERE account_id = a.id), 0) AS gst_amount_dr,
                    COALESCE((SELECT SUM(amountCr) FROM memorandum_transactionsrow WHERE account_id = a.id), 0) AS gst_amount_cr,
                    COALESCE((SELECT SUM(amountDr) - SUM(amountCr) FROM memorandum_transactionsrow WHERE account_id = a.id), 0) AS gst_due,


                   ROUND((SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') * (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) + COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherChanges})), 0) - 
                    (COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id NOT IN (${otherReceived})), 0) - 
                    COALESCE((SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < '${to_date}') * (SELECT MAX(Amount) FROM premiums WHERE account_id = a.id), 0) + COALESCE((SELECT SUM(amountDr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 31), 0) - 
                    COALESCE((SELECT SUM(amountCr) FROM transaction_row WHERE account_id = a.id AND transaction_type_id = 52), 0) + COALESCE((SELECT SUM(amountDr) - SUM(amountCr) FROM memorandum_transactionsrow WHERE account_id = a.id), 0)),2) As total
                    
                ${documentFields}

                     
 

        
                FROM 
                    accounts AS a
                JOIN 
                    members AS m ON a.member_id = m.id
                WHERE 
                    a.DefaultAC = false
                    ${
                        conditions.length > 0
                            ? 'AND ' + conditions.join(' AND ')
                            : ''
                    }
               -- LIMIT 20    
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { dealer_id, account_id, to_date },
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
