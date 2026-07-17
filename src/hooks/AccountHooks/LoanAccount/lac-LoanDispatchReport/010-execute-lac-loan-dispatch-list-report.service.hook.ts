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
interface ReportRow {
    loan_amount: number;
    pre_interest_amount: number;
    total_file_charge: number;
    insurance_processing_fees: number;
    cheque_amount: number;
    emi_amount: number;
    total: number;

    // Add other fields if necessary
}
@Injectable()
export class LACLoanDispatchReport extends BaseHook {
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
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const branch_id = previousData.fetchOptions['branch_id'];
            const from_date = `${previousData.fetchOptions['from_date']}`;
            const to_date = `${previousData.fetchOptions['to_date']} 23:59:59`;
            const account_type = previousData.fetchOptions['account_type'];
            const documentIds = previousData.fetchOptions['documents'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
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
                conditions.push(`a.dealer_id = '${dealer_id}'`);
            }
            if (ActiveStatus !== 'All') {
                conditions.push(`a.ActiveStatus = '${ActiveStatus}'`);
            }
            if (branch_id) {
                conditions.push(`a.branch_id = '${branch_id}'`);
            }

            if (filedType && filedType.length > 0) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            const AllTransactionTypesReceivedAmount =
                '18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,  86, 87';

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
                                Count(id)   As number_of_emi,
                                SUM(CASE WHEN PaidOn IS NOT NULL THEN 1 ELSE 0 END) AS paid_premium_count,
                                SUM(CASE WHEN PaidOn IS NULL THEN 1 ELSE 0 END) AS due_premium_count,
                                DAY(MAX(DueDate)) AS due_emi_date,
                                MAX(Amount) AS emi_amount
                                
                            FROM premiums
                            GROUP BY account_id
                        ),
                        transaction_stats AS (
                            SELECT 
                               -- account_id,
                               reference_account_id AS account_id,
                                SUM(CASE WHEN transaction_type_id = 8 AND balance_sheet_id  IN(1,2) THEN amountCr ELSE 0 END) AS cheque_amount
                            FROM transaction_row
                            GROUP BY reference_account_id
                        ),
                        guarantor_info AS (
                            SELECT 
                                ag.account_id,
                                CONCAT(m.name, ' [', m.member_no, ']') AS guarantor_name,
                                m.PhoneNos AS guarantor_phno,
                                m.FatherName AS guarantor_father,
                                m.PermanentAddress AS guarantor_address,
                                (SELECT AccountNumber FROM accounts WHERE member_id = m.id AND account_type = 'SM' AND ActiveStatus = true LIMIT 1) AS guarantor_sm_account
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
                            CASE 
                                WHEN a.ActiveStatus = 1 THEN 'Active'
                                ELSE 'Inactive'
                            END AS ActiveStatus,
                            sl.AccountNumber AS loan_against_deposit,
                            
                            a.created_at,
                            JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                            JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.panelty')) AS panelty,
                            JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.panelty_grace')) AS panelty_grace,
                            CONCAT(m.name, ' [', m.member_no, ']') AS member,
                            m.FatherName,
                            CASE 
                                WHEN m.CurrentAddress IS NULL OR m.CurrentAddress = '' THEN m.PermanentAddress
                                ELSE m.CurrentAddress
                            END AS Address,
                            (SELECT AccountNumber FROM accounts WHERE member_id = m.id AND account_type = 'SM' AND ActiveStatus = true LIMIT 1) AS member_sm_account,
                            m.PhoneNos,
                            m.cast,
                            g.guarantor_name,
                            g.guarantor_sm_account,
                            g.guarantor_father,
                            g.guarantor_phno,
                            g.guarantor_address,
                            
                            d.name AS Dealer,
                            a.Amount AS loan_amount,
                            COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(a.extra_info, '$.other_account_cr_amount')) AS DECIMAL(10,2)), 0) AS manually_interest,
                            -- JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFees')) AS pre_interest,
                            COALESCE(
                                CASE 
                                    WHEN JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFeesinPercent')) = 'true'
                                    OR JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFeesinPercent')) = '1'
                                    OR JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFeesinPercent')) = 1 
                                    THEN
                                        (a.Amount * CAST(JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFees')) AS DECIMAL(10,4)) / 100)
                                    ELSE
                                        CAST(JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFees')) AS DECIMAL(10,2))
                                END,
                                0
                            ) AS pre_interest_amount,
                            (
                                COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(a.extra_info, '$.other_account_cr_amount')) AS DECIMAL(10,2)), 0) +
                                COALESCE(
                                    CASE 
                                        WHEN JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFeesinPercent')) = 'true'
                                        OR JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFeesinPercent')) = '1'
                                        OR JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFeesinPercent')) = 1
                                        THEN
                                            (a.Amount * CAST(JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFees')) AS DECIMAL(10,4)) / 100)
                                        ELSE
                                            CAST(JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.ProcessingFees')) AS DECIMAL(10,2))
                                    END,
                                    0
                                )
                            ) AS total_file_charge,
                            
                            -- ROUND(CAST(COALESCE(a.extra_info->>'$.sm_amount', '0') AS DECIMAL(10,2)) / 1.18, 2) AS insurance_processing_fees,
                            -- ROUND(ROUND(CAST(COALESCE(a.extra_info->>'$.sm_amount', '0') AS DECIMAL(10,2)) / 1.18, 2) * 0.09, 2) AS cgst,
                            -- ROUND(ROUND(CAST(COALESCE(a.extra_info->>'$.sm_amount', '0') AS DECIMAL(10,2)) / 1.18, 2) * 0.09, 2) AS sgst,
                            ROUND(
                                CAST(
                                    COALESCE(
                                    a.extra_info->>'$.sm_amount',
                                    a.extra_info->>'$.insurance_amount',
                                    '0'
                                    ) AS DECIMAL(10,2)
                                ) / 1.18,
                                2
                                ) AS insurance_processing_fees,

                                ROUND(
                                ROUND(
                                    CAST(
                                    COALESCE(
                                        a.extra_info->>'$.sm_amount',
                                        a.extra_info->>'$.insurance_amount',
                                        '0'
                                    ) AS DECIMAL(10,2)
                                    ) / 1.18,
                                    2
                                ) * 0.09,
                                2
                                ) AS cgst,

                                ROUND(
                                ROUND(
                                    CAST(
                                    COALESCE(
                                        a.extra_info->>'$.sm_amount',
                                        a.extra_info->>'$.insurance_amount',
                                        '0'
                                    ) AS DECIMAL(10,2)
                                    ) / 1.18,
                                    2
                                ) * 0.09,
                                2
                                ) AS sgst,
                            

                            ts.cheque_amount,
                            ps.number_of_emi,
                            -- ps.paid_premium_count,
                            -- ps.due_premium_count,
                            ps.emi_amount,
                            COALESCE(number_of_emi * emi_amount) AS total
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
                        LEFT JOIN accounts sl ON sl.id = a.LoanAgainstAccount_id 
                        LEFT JOIN
                            guarantor_info g ON a.id = g.account_id   
                        WHERE 
                            a.DefaultAC = false
                            AND 
                            a.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59'
                            ${
                                conditions.length > 0
                                    ? 'AND ' + conditions.join(' AND ')
                                    : ''
                            }
                    `;

            // const data = await this.sequelize.query(sql, {
            //     type: QueryTypes.SELECT,
            //     replacements: { dealer_id, from_date, to_date },
            // });
            const data: ReportRow[] = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            // Calculate total sums
            const totalSums = data.reduce(
                (acc, row) => {
                    acc.loan_amount += Number(row.loan_amount) || 0;
                    // acc.pre_interest_amount +=
                    //     Number(row.pre_interest_amount) || 0;
                    acc.total_file_charge += Number(row.total_file_charge) || 0;
                    acc.insurance_processing_fees +=
                        Number(row.insurance_processing_fees) || 0;
                    acc.cheque_amount += Number(row.cheque_amount) || 0;
                    acc.emi_amount += Number(row.emi_amount) || 0;
                    acc.total += Number(row.total) || 0;
                    return acc;
                },
                {
                    loan_amount: 0,
                    // pre_interest_amount: 0,
                    total_file_charge: 0,
                    insurance_processing_fees: 0,
                    cheque_amount: 0,
                    emi_amount: 0,
                    total: 0,
                },
            );

            return {
                count: data.length,
                rows: data,
                totals: totalSums,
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
