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
            // let bikeAndLegalCondition =
            //     '(a.is_bike_returned = true OR a.bike_surrendered = false) AND a.is_given_for_legal_process = false';
            if (bike_surrendered === 'exclude') {
                // conditions.push(
                //     '(a.is_bike_returned = true OR a.bike_surrendered = false)',
                // );
                conditions.push(
                    '(a.bike_surrendered = false OR ( a.bike_surrendered = true AND a.is_bike_returned = true ) OR ( a.bike_surrendered = true AND a.is_bike_auctioned = true ))',
                );
            }
            // conditions.push(bikeAndLegalCondition);
            conditions.push(
                `(a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))`,
            );
            // const bikeAndLegalCondition = `a.is_in_legal = false AND a.is_given_for_legal_process = false AND a.is_in_arbitration = false`;
            // conditions.push(bikeAndLegalCondition);

            if (filedType && filedType.length > 0) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            const otherChanges =
                '65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84,31,8,28';
            const otherReceived =
                '52, 65, 70, 68, 77, 86, 80, 84, 83, 66, 71, 75, 78, 69, 82, 81, 84';

            const AllTransactionTypesReceivedAmount =
                '18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,  86, 87';

            // switch (recovery_type) {
            //     case 'is_given_for_legal_process':
            //         conditions.push(`a.is_given_for_legal_process = true`);
            //         break;
            //     case 'is_in_legal':
            //         conditions.push(`a.is_in_legal = true`);
            //         break;
            //     case 'is_in_recovery':
            //         conditions.push(
            //             `a.is_in_legal = false AND a.is_given_for_legal_process = false`,
            //         );
            //         break;
            //     case 'is_in_arbitration':
            //         conditions.push(`a.is_in_arbitration = true`);
            //         break;
            // }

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
            // if (documents.length > 0) {
            //     documentFields = documents
            //         .map((doc) => {
            //             const { id, name } = doc;
            //             return `,
            //             (SELECT subdoc.Description FROM documents_submitted AS subdoc
            //              LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id
            //              WHERE subdoc.accounts_id = a.id
            //              AND doc.id = ${id}) AS "${name.replace(/"/g, '""')}"
            //              ORDER BY id DESC LIMIT 1
            //              `;
            //         })
            //         .join('');
            // }
            if (documents.length > 0) {
                documentFields = documents
                    .map((doc) => {
                        const { id, name } = doc;
                        return `,(
                            SELECT subdoc.Description 
                            FROM documents_submitted AS subdoc 
                            LEFT JOIN documents AS doc ON subdoc.documents_id = doc.id 
                            WHERE subdoc.accounts_id = a.id 
                            AND doc.id = ${id}
                            ORDER BY subdoc.id DESC LIMIT 1
                        ) AS "${name.replace(/"/g, '""')}"`;
                    })
                    .join('');
            }

            const sql = `
                        WITH premium_stats AS (
                            SELECT 
                                account_id,
                                        COUNT(id) AS total_premium_count,
                                SUM(CASE WHEN PaidOn IS NOT NULL AND DueDate < '${to_date}' THEN 1 ELSE 0 END) AS paid_premium_count,
                                SUM(CASE WHEN PaidOn IS NULL AND DueDate < '${to_date}' THEN 1 ELSE 0 END) AS due_premium_count,
                                DAY(MAX(DueDate)) AS due_emi_date,
                                MAX(Amount) AS emi_amount,
                                MAX(DueDate) AS max_due_date
                            FROM premiums
                            GROUP BY account_id
                        ),
                        transaction_stats AS (
                            SELECT 
                                account_id,
                                MAX(CASE WHEN transaction_type_id IN (${AllTransactionTypesReceivedAmount}) THEN created_at ELSE NULL END) AS last_transaction_date,
                               -- SUM(CASE WHEN transaction_type_id = 31 THEN amountDr ELSE 0 END) AS due_penalty,
                               -- SUM(CASE WHEN transaction_type_id = 52 THEN amountCr ELSE 0 END) AS received_penalty,
                               SUM(CASE WHEN transaction_type_id = 31 AND created_at <= '2026-08-31 23:59:59' THEN amountDr ELSE 0 END) AS due_penalty,
                                SUM(CASE WHEN transaction_type_id = 52 AND created_at <= '2026-08-31 23:59:59' THEN amountCr ELSE 0 END) AS received_penalty,    
                                SUM(CASE WHEN transaction_type_id NOT IN (${otherChanges}) THEN amountDr ELSE 0 END) AS other_charges,
                                SUM(CASE WHEN transaction_type_id NOT IN (${otherReceived}) THEN amountCr ELSE 0 END) AS ort
                            FROM transaction_row
                            GROUP BY account_id
                        ),
                        -- memorandum_stats AS (
                        --     SELECT 
                        --         account_id,
                        --         COALESCE(SUM(amountDr), 0) AS gst_amount_dr,
                        --         COALESCE(SUM(amountCr), 0) AS gst_amount_cr
                        --     FROM memorandum_transactionsrow
                        --     GROUP BY account_id
                        -- ),
                        memorandum_stats AS (
                            SELECT 
                                mtr.account_id,
                                COALESCE(SUM(CASE WHEN mt.memorandum_type NOT IN ('PenaltyAmountReceived', 'PenaltyAccountAmountDeposit') THEN mtr.amountDr ELSE 0 END), 0) AS gst_amount_dr,
                                COALESCE(SUM(CASE WHEN mt.memorandum_type NOT IN ('PenaltyAmountReceived', 'PenaltyAccountAmountDeposit') THEN mtr.amountCr ELSE 0 END), 0) AS gst_amount_cr,
                                COALESCE(SUM(CASE WHEN mt.memorandum_type IN ('PenaltyAmountReceived', 'PenaltyAccountAmountDeposit') THEN mtr.amountDr ELSE 0 END), 0) AS memo_penalty_dr,
                                COALESCE(SUM(CASE WHEN mt.memorandum_type IN ('PenaltyAmountReceived', 'PenaltyAccountAmountDeposit') THEN mtr.amountCr ELSE 0 END), 0) AS memo_penalty_cr
                            FROM memorandum_transactionsrow mtr
                            JOIN memorandum_transactions mt ON mtr.memorandum_transaction_id = mt.id
                            GROUP BY mtr.account_id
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
                        -- ,
                        -- legal_case_amount AS (
                        --     SELECT 
                        --         account_id,
                        --         MAX(amount) AS legal_case_amount
                        --     FROM account_legal_case
                        --     GROUP BY account_id
                        -- )
                        SELECT 
                            a.AccountNumber,
                            ro.name as ro_name,
                            CASE
                                WHEN ps.due_premium_count = 0 AND ps.max_due_date >= '${to_date}' THEN 'NO_DUES'
                                WHEN ps.paid_premium_count = 0 AND ps.due_premium_count > 0 AND ps.max_due_date >= '${to_date}' THEN 'NON_STARTER'
                                WHEN ps.due_premium_count > 0 AND ps.due_premium_count <= 2 AND ps.max_due_date >= '${to_date}' THEN 'DUE_LIST'
                                WHEN ps.due_premium_count > 2 AND ps.due_premium_count <= 4 AND ps.max_due_date >= '${to_date}' THEN 'HARD_LIST'
                                WHEN ps.due_premium_count >= 5 AND ps.max_due_date >= '${to_date}' THEN 'NPA'
                                WHEN ps.max_due_date < '${to_date}' THEN 'TIME_COLLAPSE'
                                ELSE 'UNDEFINED'
                            END AS account_in,
                            a.created_at,
                           -- a.maturity_date,
                            a.Amount AS loan_amount,
                            JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                            a.CurrentBalanceDr - a.CurrentBalanceCr AS CurrentBalance,
                           -- lca.legal_case_amount,
                            m.name AS member_name,
                            m.FatherName,
                            m.PhoneNos,
                            m.PhoneNo1,
                            m.PhoneNo2,
                            m.CurrentAddress,
                            m.PermanentAddress,
                            m.colony AS "Colony / FALLA",
                            m.village,
                            m.post,
                            m.landmark,
                            m.tehsil,
                            m.district,
                            m.city,
                            m.pin_code,
                            m.state,
                            d.name AS Dealer,
                            g.guarantor_name,
                            g.guarantor_phno,
                            g.guarantor_address,
                            g.guarantor_father,
                            COALESCE(ps.total_premium_count, 0) AS total_premium_count,
                            COALESCE(ps.paid_premium_count, 0) AS paid_premium_count,
                            COALESCE(ps.due_premium_count, 0) AS due_premium_count,
                            ps.due_emi_date,
                            
                            ts.last_transaction_date,
                            COALESCE(ps.emi_amount, 0) AS emi_amount,
                            COALESCE(ps.due_premium_count, 0) * COALESCE(ps.emi_amount, 0) AS Emi_due_amount,
                            COALESCE(ts.due_penalty, 0) AS due_penalty,
                            COALESCE(ts.received_penalty, 0) AS received_penalty,
                            COALESCE(ts.due_penalty, 0) - COALESCE(ts.received_penalty, 0) AS remaining_penalty,
                            COALESCE(ms.memo_penalty_dr, 0) AS memo_penalty_dr,
                            COALESCE(ms.memo_penalty_cr, 0) AS memo_penalty_cr,
                            COALESCE(ms.memo_penalty_dr, 0) - COALESCE(ms.memo_penalty_cr, 0) AS memo_remaining_penalty,
                            COALESCE(ts.other_charges, 0) AS other_charges,
                            COALESCE(ts.ort, 0) - (COALESCE(ps.paid_premium_count, 0) * COALESCE(ps.emi_amount, 0)) AS other_received,
                            ROUND(COALESCE(ts.other_charges, 0) - (COALESCE(ts.ort, 0) - (COALESCE(ps.paid_premium_count, 0) * COALESCE(ps.emi_amount, 0))),2) AS remaining_other_amount,
                            COALESCE(ms.gst_amount_dr, 0) AS gst_amount_dr,
                            COALESCE(ms.gst_amount_cr, 0) AS gst_amount_cr,
                            COALESCE(ms.gst_amount_dr, 0) - COALESCE(ms.gst_amount_cr, 0) AS gst_due,
                            ROUND(
                                (COALESCE(ps.due_premium_count, 0) * COALESCE(ps.emi_amount, 0)) + 
                                (COALESCE(ts.due_penalty, 0) - COALESCE(ts.received_penalty, 0)) + 
                                (COALESCE(ts.other_charges, 0) - (COALESCE(ts.ort, 0) - (COALESCE(ps.paid_premium_count, 0) * COALESCE(ps.emi_amount, 0)))) + 
                                (COALESCE(ms.gst_amount_dr, 0) - COALESCE(ms.gst_amount_cr, 0)) + (COALESCE(ms.memo_penalty_dr, 0) - COALESCE(ms.memo_penalty_cr, 0))
                            , 2) AS total
                            ${documentFields}
                        FROM 
                            accounts AS a
                        JOIN 
                            members AS m ON a.member_id = m.id
                        LEFT JOIN
                            dealers d ON a.dealer_id = d.id
                        LEFT JOIN
                            premium_stats ps ON a.id = ps.account_id
                        LEFT JOIN
                            transaction_stats ts ON a.id = ts.account_id
                        LEFT JOIN
                            memorandum_stats ms ON a.id = ms.account_id
                        LEFT JOIN
                            guarantor_info g ON a.id = g.account_id
                        LEFT JOIN 
                            mos AS ro ON a.mo_id = ro.id
                        -- LEFT JOIN
                        --     legal_case_amount lca ON a.id = lca.account_id
                         
                        WHERE 
                        a.DefaultAC = false AND a.ActiveStatus = true
                        ${
                            conditions.length > 0
                                ? 'AND ' + conditions.join(' AND ')
                                : ''
                        }
                        `;
            // AND (
            //     ${
            //         report_type === 'All'
            //             ? `
            //         (ps.due_premium_count > 0 OR ps.paid_premium_count > 0)
            //         AND (ps.due_premium_count > 0 OR ps.paid_premium_count > 0)
            //         AND NOT (ps.due_premium_count = 0 AND ps.max_due_date >= '${to_date}')  -- Exclude NO_DUES
            //         AND NOT (ps.paid_premium_count = 0 AND ps.due_premium_count > 0 AND ps.max_due_date >= '${to_date}')  -- Exclude NON_STARTER
            //     `
            //             : '1=1'
            //     }
            // )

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
