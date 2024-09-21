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
export class LACLegalDuesToReceivedListReport extends BaseHook {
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
            const from_date = previousData.fetchOptions['from_date'];
            const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
            const account_type = previousData.fetchOptions['account_type'];
            // const account_type = previousData.fetchOptions['account_type'];
            const repayment_mode = previousData.fetchOptions['repayment_mode'];
            const status = previousData.fetchOptions['status'].value;
            const dealer_id = previousData.fetchOptions['dealer_id'];
            const legal_status = previousData.fetchOptions['legal_status'];
            // console.log('account_type', status);
            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });
            console.log('status', previousData.fetchOptions);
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
            console.log('filedType', filedType);
            const conditions = [];
            const filedTypeList = filedType
                .map((type) => `'${type}'`)
                .join(',');

            console.log('filedTypeList', filedTypeList);
            if (dealer_id) {
                conditions.push(`a.dealer_id = :dealer_id`);
            }
            if (status !== undefined && status !== 'All') {
                conditions.push(`a.ActiveStatus = :status`);
            }
            if (repayment_mode !== 'All') {
                conditions.push(`a.repayment_mode = :repayment_mode`);
            }
            if (filedType && filedType.length > 0) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }
            // conditions.push(` a.is_in_arbitration = true`);
            conditions.push(`p.DueDate >= :from_date AND p.DueDate < :to_date`);

            if (legal_status) {
                switch (legal_status) {
                    case 'is_in_legal':
                        conditions.push(`a.is_in_legal = 1`);
                        break;
                    case 'is_given_for_legal_process':
                        conditions.push(
                            `a.is_in_legal = false AND a.is_in_arbitration = false AND a.is_given_for_legal_process = true`,
                        );
                        break;
                    case 'is_in_arbitration':
                        conditions.push(`a.is_in_arbitration = true`);
                        break;
                    default:
                        conditions.push(
                            `(a.is_in_legal = true OR a.is_given_for_legal_process = true OR a.is_in_arbitration = true)`,
                        );
                        break;
                }
            }

            const otherChanges = '18,52,55';
            const sql = `
                SELECT 
                    a.AccountNumber,
                    m.name AS member_name,
                    m.FatherName,
                    m.PermanentAddress,
                    m.PhoneNos,
                    COALESCE((SELECT MAX(created_at) FROM transaction_row WHERE account_id = a.id AND transaction_type_id IN (${otherChanges})), 0) AS last_transaction_date,
                    (SELECT Amount FROM premiums WHERE account_id = a.id ORDER BY id DESC LIMIT 1) AS emi_amount,
                    a.ActiveStatus,
                    p.DueDate,
                    (SELECT name FROM dealers WHERE id = a.dealer_id) AS Dealer,
                    (SELECT ag_m.name FROM members ag_m JOIN agents ag ON ag.member_id = ag_m.id WHERE ag.id = a.agent_id) AS agent_name,
                    a.repayment_mode,
                    a.account_type,
                    a.is_in_legal,
                    a.is_given_for_legal_process,
                    a.legal_process_given_date,
                    a.is_in_arbitration,
                    a.legal_filing_date

                FROM 
                    accounts AS a
                JOIN 
                    members AS m ON a.member_id = m.id
                LEFT JOIN
                    premiums AS p ON p.account_id = a.id
                WHERE  
                    a.DefaultAC = false
                    ${
                        conditions.length > 0
                            ? 'AND ' + conditions.join(' AND ')
                            : ''
                    }
               
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                replacements: {
                    dealer_id,
                    from_date,
                    to_date,
                    status,
                    repayment_mode,
                },
            });

            const sumSql = `
                    SELECT 
                        SUM(COALESCE(CAST(emi_amount AS DECIMAL(15,2)), 0)) AS total_emi_amount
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
                    status,
                    repayment_mode,
                },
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
