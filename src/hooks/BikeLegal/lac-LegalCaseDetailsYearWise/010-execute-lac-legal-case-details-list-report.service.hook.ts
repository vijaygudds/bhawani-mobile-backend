import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import Document from 'src/models/Document';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACLegalCaseDetailsReport extends BaseHook {
    constructor(
        @InjectModel(Document)
        private docModel: typeof Document,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        try {
            // console.log('previousData.fetchOptions', previousData.fetchOptions);
            // throw new Error('Detailed');
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const court_name = previousData.fetchOptions['court_name'];
            const account_id = previousData.fetchOptions['account_id'];
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            const legal_status = previousData.fetchOptions['legal_status'];
            const account_type = previousData.fetchOptions['account_type'];
            const is_bike_auctioned =
                previousData.fetchOptions['is_bike_auctioned'];
            // const lastHearingStage = previousData.fetchOptions['hearing_stage'];
            const is_legal_case_finalised =
                previousData.fetchOptions['is_legal_case_finalised'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
            const documentIds = previousData.fetchOptions['documents'];

            console.log('legal case details', previousData.fetchOptions);
            // if (from_date === null) {
            //     from_date = '1970-01-01';
            // }
            const documents = await this.docModel.findAll({
                where: {
                    id: { [Op.in]: documentIds },
                },
                transaction,
            });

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
            // if (is_legal_case_finalised !== 'All') {
            //     conditions.push(
            //         `a.is_legal_case_finalised = :is_legal_case_finalised AND a.legal_case_finalised_on >= :from_date AND a.legal_case_finalised_on < :to_date`,
            //     );
            // }
            if (ActiveStatus !== 'All') {
                conditions.push(`a.ActiveStatus = :ActiveStatus `);
                // conditions.push(`a.is_legal_case_finalised = :ActiveStatus `);
            }
            if (is_legal_case_finalised !== 'All') {
                // conditions.push(`a.ActiveStatus = :ActiveStatus `);
                conditions.push(
                    `a.is_legal_case_finalised = :is_legal_case_finalised `,
                );
            }
            if (is_bike_auctioned !== 'All') {
                conditions.push(`a.is_bike_auctioned = :is_bike_auctioned `);
            }
            // if (ActiveStatus !== 'All') {
            //     conditions.push(`a.ActiveStatus = :ActiveStatus`);
            // }
            if (account_id) {
                conditions.push(`a.id = :account_id`);
            }
            if (filedType && filedType.length > 0) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            // if (lastHearingStage !== 'All') {
            //     conditions.push(`lh.stage = :lastHearingStage`);
            // }
            if (court_name) {
                console.log('court_name', court_name);
                conditions.push('lc.court LIKE :court_name');
            }
            if (legal_status === 'All') {
                // conditions.push(
                //     `(a.is_in_legal = true OR a.is_in_arbitration = true OR a.is_given_for_legal_process = true)
                //     AND (a.legal_filing_date >= :from_date AND a.legal_filing_date <= :to_date OR a.arbitration_on >= :from_date AND a.arbitration_on <= :to_date OR a.legal_process_given_date >= :from_date AND a.legal_process_given_date < :to_date)
                //     `,
                // );
                conditions.push(`
                    (
                        a.is_in_legal = true
                        OR a.is_in_arbitration = true
                        OR a.is_given_for_legal_process = true
                    )
                    `);
                // conditions.push(
                //     `a.is_given_for_legal_process = true
                //     -- (a.is_in_legal = true OR a.is_in_arbitration = true OR a.is_given_for_legal_process = true)

                //      -- AND (
                //      --     (a.legal_filing_date >= :from_date AND a.legal_filing_date <= :to_date) OR
                //      --     (a.arbitration_on >= :from_date AND a.arbitration_on <= :to_date) OR
                //      --     (a.legal_process_given_date >= :from_date AND a.legal_process_given_date <= :to_date)
                //      -- )
                //          `,
                // );
            } else {
                switch (legal_status) {
                    case 'is_in_legal':
                        conditions.push(
                            `a.is_in_legal = true 
                           --  AND a.legal_filing_date >= :from_date AND a.legal_filing_date <= :to_date
                             `,
                        );
                        break;
                    case 'is_in_arbitration':
                        // conditions.push(
                        //     `(a.is_in_arbitration = TRUE OR a.is_in_arbitration IS NOT NULL)
                        //   --   AND a.arbitration_on >= :from_date AND a.arbitration_on <= :to_date`,
                        // );
                        conditions.push(
                            `(a.is_in_arbitration = TRUE OR a.is_in_arbitration IS NULL)`,
                        );

                        break;
                    // case 'is_in_arbitration_process':
                    //     conditions.push(
                    //         `a.is_given_for_legal_process = true
                    //          AND a.is_in_arbitration = false
                    //          AND a.is_in_legal = false
                    //          AND a.is_legal_case_finalised = false
                    //          AND a.legal_case_not_submitted_reason IS NOT NULL
                    //          AND a.legal_case_not_submitted_reason != ''
                    //          AND a.legal_process_given_date >= :from_date AND a.legal_process_given_date < :to_date
                    //         `,
                    //     );
                    //     break;
                    case 'is_in_legal_process':
                        conditions.push(
                            `-- a.is_in_legal = false  
                             -- AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL) 
                             -- AND 
                             a.is_given_for_legal_process = true
                            -- AND a.legal_process_given_date >= :from_date AND a.legal_process_given_date < :to_date
                             `,
                        );
                        // AND (a.legal_case_not_submitted_reason IS NULL OR a.legal_case_not_submitted_reason = '')
                        break;
                }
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
                WITH 
                --    premium_stats AS (
                --     SELECT 
                --         account_id,
                --         COUNT(*) AS no_of_emi,
                --         SUM(CASE WHEN PaidOn IS NOT NULL THEN 1 ELSE 0 END) AS paid_premium_count,
                --         SUM(CASE WHEN PaidOn IS NULL AND DueDate < :to_date THEN 1 ELSE 0 END) AS due_premium_count,
                --         MAX(DueDate) AS maturity_date,
                --         MAX(Amount) AS emi_amount,
                --         SUM(CASE WHEN PaidOn IS NOT NULL THEN Amount ELSE 0 END) AS paid_premium_amount
                --     FROM premiums
                --     GROUP BY account_id
                -- ),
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
                ),
                latest_legal_info AS (
                    SELECT legal_info.*
                    FROM account_legal_info legal_info
                    INNER JOIN (
                        SELECT account_id, MAX(id) as max_id
                        FROM account_legal_info
                        GROUP BY account_id
                    ) latest ON legal_info.account_id = latest.account_id AND legal_info.id = latest.max_id
                ),
                latest_legal_case AS (
                    SELECT lc.*
                    FROM account_legal_case lc
                    INNER JOIN (
                        SELECT account_id, MAX(id) as max_id
                        FROM account_legal_case
                        GROUP BY account_id
                    ) latest ON lc.account_id = latest.account_id AND lc.id = latest.max_id
                )
                -- ,
                -- latest_hearing AS (
                --     SELECT 
                --         lch.legalcase_id,
                --         lch.stage
                --     FROM account_legal_case_hearing lch
                --     INNER JOIN (
                --         SELECT legalcase_id, MAX(id) as max_id
                --         FROM account_legal_case_hearing
                --         GROUP BY legalcase_id
                --     ) latest ON lch.legalcase_id = latest.legalcase_id AND lch.id = latest.max_id
                -- )
                ,
                 memorandum_stats AS (
                    SELECT
                        mtr.account_id,
                        COALESCE(SUM(mtr.amountDr), 0) AS gst_amount_dr,
                        COALESCE(SUM(mtr.amountCr), 0) AS gst_amount_cr
                    FROM memorandum_transactionsrow mtr
                    GROUP BY mtr.account_id
                )
                SELECT 
                    a.AccountNumber,
                    a.created_at,
                    a.ActiveStatus,
                   -- lc.name AS legal_case_no,
                    lc.court AS court_name,
                    legal_info.court_place,
                    lc.case_on,
                    lc.autorised_person,
                    lc.advocate,
                    m.name AS member_name,
                    -- m.cast,
                    m.FatherName,
                    m.CurrentAddress,
                    m.PermanentAddress,
                    -- m.colony AS "Colony / FALLA",
                    -- m.landmark,
                    -- m.village,
                    -- m.post,
                    -- m.tehsil,
                    -- m.city,
                    -- m.state,
                    -- m.pin_code,
                    -- m.district,
                    m.PhoneNos,
                    d.name AS Dealer,
                    a.bike_surrendered_on,
                    a.bike_auctioned_on,
                    (SELECT
                        CASE 
                            WHEN a.is_bike_auctioned = 1 THEN 'YES'
                            ELSE 'NO'
                        END
                    ) AS Bike_Auctioned,
                    a.Amount AS loan_amount,
                    g.guarantor_name,
                    -- g.guarantor_phno,
                    -- g.guarantor_address,
                    -- g.guarantor_father,
                    -- COALESCE(ps.no_of_emi, 0) AS no_of_emi,
                    -- COALESCE(ps.paid_premium_count, 0) AS paid_premium_count,
                    -- COALESCE(ps.due_premium_count, 0) AS due_premium_count,
                    -- ps.maturity_date,
                    -- COALESCE(ps.emi_amount, 0) AS emi_amount,
                    -- COALESCE(ps.due_premium_count, 0) * COALESCE(ps.emi_amount, 0) AS Emi_due_amount,
                    -- COALESCE(ps.paid_premium_amount, 0) AS paid_premium_amount,
                    (a.CurrentBalanceDr - a.CurrentBalanceCr) As current_balance,
                    COALESCE(SUM(ms.gst_amount_dr - ms.gst_amount_cr), 0) AS gst_balance,
                    a.CurrentBalanceCr as total_credit,
                    
                   -- lh.stage As last_hearing_stage,
                    -- a.cheque_presented_in_bank_on,
                    -- a.cheque_returned_on,
                    -- a.notice_sent_after_cheque_returned_on,
                    (SELECT
                        CASE 
                            WHEN a.is_legal_case_finalised = 1 THEN 'YES'
                            ELSE 'NO'
                        END
                    ) AS Case_Finalized,
                    a.legal_case_finalised_on,
                    -- a.legal_case_not_submitted_reason,
                    -- lc.remarks AS legal_case_remark,
                    lc.amount AS legal_case_amount,
                    a.legal_process_given_date
                    
                    ${documentFields}
                FROM 
                    accounts AS a
                JOIN 
                    members AS m ON a.member_id = m.id
                LEFT JOIN
                    dealers AS d ON a.dealer_id = d.id
                LEFT JOIN
                    latest_legal_case AS lc ON lc.account_id = a.id    
                LEFT JOIN
                    latest_legal_info AS legal_info ON legal_info.account_id = a.id    
                -- LEFT JOIN
                --     latest_hearing lh ON lh.legalcase_id = lc.id
               -- LEFT JOIN
            --     premium_stats ps ON a.id = ps.account_id
                LEFT JOIN
                    guarantor_info g ON a.id = g.account_id
                LEFT JOIN 
                    memorandum_stats AS ms ON ms.account_id = a.id    
                WHERE 
                    a.DefaultAC = false 
                    AND a.scheme_type = 'Loan'
                    AND a.created_at BETWEEN :from_date AND :to_date 
                    ${
                        conditions.length > 0
                            ? 'AND ' + conditions.join(' AND ')
                            : ''
                    }
                GROUP BY 
                    a.id, lc.id
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: {
                    dealer_id,
                    from_date,
                    to_date,
                    legal_status,
                    ActiveStatus,
                    account_type,
                    account_id,
                    is_bike_auctioned,
                    is_legal_case_finalised,
                    // lastHearingStage,
                    court_name: `%${court_name}%`, // Add wildcards for partial matching
                },
            });

            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(current_balance AS DECIMAL(15,2)), 0)) AS total_current_balance,
                        SUM(COALESCE(CAST(gst_balance AS DECIMAL(15,2)), 0)) AS total_gst_balance,
                        SUM(COALESCE(CAST(legal_case_amount AS DECIMAL(15,2)), 0)) AS total_legal_case_amount
                    FROM (
                        ${sql}
                    ) AS subquery;
                `;

            const totals = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
                replacements: {
                    dealer_id,
                    from_date,
                    to_date,
                    legal_status,
                    ActiveStatus,
                    account_type,
                    account_id,
                    is_bike_auctioned,
                    is_legal_case_finalised,
                    // lastHearingStage,
                    court_name: `%${court_name}%`, // Add wildcards for partial matching
                },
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
