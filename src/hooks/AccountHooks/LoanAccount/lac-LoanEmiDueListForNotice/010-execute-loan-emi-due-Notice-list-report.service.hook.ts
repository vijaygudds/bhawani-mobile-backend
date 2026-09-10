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
export class LACLoanEmiDueListForNoticeReport extends BaseHook {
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
            const bike_surrendered =
                previousData.fetchOptions['bike_surrendered'];
            console.log('data', previousData.fetchOptions);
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
            if (bike_surrendered === 'exclude') {
                conditions.push(
                    '(a.is_bike_returned = true OR a.bike_surrendered = false)',
                );
            }
            // conditions.push(bikeAndLegalCondition);
            // conditions.push(
            //     `(a.is_in_legal = 0 AND a.is_given_for_legal_process = 0 AND a.is_in_arbitration = NULL)`,
            // );
            conditions.push(
                `(a.is_in_legal = 0 AND a.is_given_for_legal_process = 0 AND (a.is_in_arbitration IS NULL OR a.is_in_arbitration = 0))`,
            );

            if (filedType && filedType.length > 0) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            // const otherChanges =
            //     '65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84,31,8,28';
            // const otherReceived =
            //     '52, 65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84';

            // const AllTransactionTypesReceivedAmount =
            //     '18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,  86, 87';

            switch (report_type) {
                case 'Society Notice':
                    conditions.push(`
                       -- (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') = 2
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DATE_ADD(DueDate, INTERVAL 15 DAY) < '${to_date}') = 2
                        AND (a.society_notice_sent_on IS NULL OR a.society_notice_sent_on < DATE_SUB('${to_date}', INTERVAL 6 MONTH))
                        AND (a.legal_notice_sent_on IS NULL OR a.legal_notice_sent_on < DATE_SUB('${to_date}', INTERVAL 6 MONTH))
                        AND NOT EXISTS (
                            SELECT 1 FROM transaction_row tr
                            WHERE tr.account_id = a.id
                            AND tr.transaction_type_id IN (18,99)
                            AND tr.amountCr > 0
                            AND tr.created_at > DATE_SUB('${to_date}', INTERVAL 1 MONTH))
                    `);
                    break;

                case 'Legal Notice':
                    conditions.push(`
                       -- (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < '${to_date}') >= 4
                        (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DATE_ADD(DueDate, INTERVAL 15 DAY) < '${to_date}') >= 4
                        AND NOT EXISTS (
                            SELECT 1 FROM transaction_row tr
                            WHERE tr.account_id = a.id
                            AND tr.transaction_type_id = IN (18,99)
                            AND tr.amountCr > 0
                            AND tr.created_at > DATE_SUB('${to_date}', INTERVAL 2 MONTH)
                        )
                        AND (a.legal_notice_sent_on IS NULL OR a.legal_notice_sent_on < DATE_SUB('${to_date}', INTERVAL 6 MONTH))
                    `);
                    break;

                // Add other cases as needed
            }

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
                        WITH premium_stats AS (
                            SELECT 
                                account_id,
                                SUM(CASE WHEN PaidOn IS NOT NULL AND DueDate < '${to_date}' THEN 1 ELSE 0 END) AS paid_premium_count,
                                SUM(CASE WHEN PaidOn IS NULL AND DueDate < '${to_date}' THEN 1 ELSE 0 END) AS due_premium_count,
                                DAY(MAX(DueDate)) AS due_emi_date,
                                MAX(Amount) AS emi_amount
                            FROM premiums
                            GROUP BY account_id
                        ),
                        transaction_stats AS (
                            SELECT 
                                account_id,
                                MAX(CASE WHEN transaction_type_id IN (18,99)  THEN created_at ELSE NULL END) AS last_transaction_date
                            FROM transaction_row
                            GROUP BY account_id
                        ),    
                         
                         guarantor_info AS (
                             SELECT 
                                 ag.account_id,
                                 m.name AS guarantor_name,
                                 m.PhoneNos AS guarantor_phno,
                                 m.PermanentAddress AS guarantor_address,
                                 m.FatherName AS guarantor_father
                             FROM account_guarantors ag
                             JOIN members m ON ag.member_id = m.id
                             WHERE ag.id = (
                                 SELECT MIN(id) 
                                 FROM account_guarantors 
                                 WHERE account_id = ag.account_id
                             )
                         )
                        SELECT 
                            a.AccountNumber,
                           -- ro.name as ro_name,
                            a.created_at,
                           -- a.maturity_date,
                            a.Amount AS loan_amount,
                            -- JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                           -- a.CurrentBalanceDr - a.CurrentBalanceCr AS CurrentBalance,
                           -- lca.legal_case_amount,
                            m.name AS member_name,
                            m.FatherName,
                            m.PhoneNos,
                            m.CurrentAddress,
                            m.landmark,
                            m.colony As Falla,
                            m.village,
                            m.post,
                            m.tehsil,
                            m.district,
                            m.city,
                            m.city,
                            m.pin_code,
                            m.state,
                            -- d.name AS Dealer,
                            g.guarantor_name,
                            g.guarantor_phno,
                            g.guarantor_address,
                            g.guarantor_father,
                            COALESCE(ps.paid_premium_count, 0) AS paid_premium_count,
                            COALESCE(ps.due_premium_count, 0) AS due_premium_count,
                            ps.due_emi_date,
                            ts.last_transaction_date,
                            COALESCE(ps.emi_amount, 0) AS emi_amount,
                            COALESCE(ps.due_premium_count, 0) * COALESCE(ps.emi_amount, 0) AS Emi_due_amount,
                            a.society_notice_sent_on,
                            a.legal_notice_sent_on
                            ${documentFields}
                        FROM 
                            accounts AS a
                        JOIN 
                            members AS m ON a.member_id = m.id
                        -- LEFT JOIN
                        --     dealers d ON a.dealer_id = d.id
                        LEFT JOIN
                            premium_stats ps ON a.id = ps.account_id
                        LEFT JOIN
                            transaction_stats ts ON a.id = ts.account_id
                        LEFT JOIN
                            guarantor_info g ON a.id = g.account_id
                        -- LEFT JOIN 
                        --     mos AS ro ON a.mo_id = ro.id
                        WHERE 
                        a.DefaultAC = false AND a.ActiveStatus = true
                        ${
                            conditions.length > 0
                                ? 'AND ' + conditions.join(' AND ')
                                : ''
                        }
                    `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: { dealer_id, account_id, to_date },
            });
            // Initialize an object to store the sums of the required fields
            // const sumSql = `
            //         SELECT
            //             SUM(COALESCE(CAST(emi_amount AS DECIMAL(15,2)), 0)) AS total_emi_amount,
            //             SUM(COALESCE(CAST(Emi_due_amount AS DECIMAL(15,2)), 0)) AS total_emi_due_amount,
            //            -- SUM(COALESCE(CAST(due_penalty AS DECIMAL(15,2)), 0)) AS total_due_penalty,
            //            -- SUM(COALESCE(CAST(received_penalty AS DECIMAL(15,2)), 0)) AS total_received_penalty,
            //             SUM(COALESCE(CAST(remaining_penalty AS DECIMAL(15,2)), 0)) AS total_remaining_penalty,
            //         --  SUM(COALESCE(CAST(other_charges AS DECIMAL(15,2)), 0)) AS total_other_charges,
            //         --  SUM(COALESCE(CAST(other_received AS DECIMAL(15,2)), 0)) AS total_other_received,
            //             SUM(COALESCE(CAST(remaining_other_amount AS DECIMAL(15,2)), 0)) AS total_remaining_other_amount,
            //            -- SUM(COALESCE(CAST(gst_amount_dr AS DECIMAL(15,2)), 0)) AS total_gst_amount_dr,
            //            -- SUM(COALESCE(CAST(gst_amount_cr AS DECIMAL(15,2)), 0)) AS total_gst_amount_cr,
            //             SUM(COALESCE(CAST(gst_due AS DECIMAL(15,2)), 0)) AS total_gst_due,
            //             SUM(COALESCE(CAST(total AS DECIMAL(15,2)), 0)) AS total_sum
            //         FROM (
            //             ${sql}
            //         ) AS subquery;
            //     `;

            // const totals = await this.sequelize.query(sumSql, {
            //     type: QueryTypes.SELECT,
            //     replacements: { dealer_id, account_id, to_date },
            // });

            return {
                count: data.length,
                rows: data,
                // totals: totals[0], // return the calculated sums
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
