import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { threadId } from 'worker_threads';

@Injectable()
export class LACClosingBalanceOfAccountReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            console.log('previousData', previousData);
            // throw new Error(`Cannot execute`);
            const asOnDate =
                new MyDate(previousData.fetchOptions['till_date']).toString() +
                ' 23:59:59';
            const accountType = previousData.fetchOptions['account_type'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
            const MaturedStatus = previousData.fetchOptions['MaturedStatus'];
            // const limit = previousData.fetchOptions['limit'];
            // const offset = previousData.fetchOptions['offset'];

            const conditions = [];

            if (ActiveStatus !== 'All') {
                conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
            }
            if (MaturedStatus !== 'All') {
                conditions.push(`a.MaturedStatus = ${MaturedStatus}`);
            }

            if (accountType !== 'Loan' && accountType) {
                conditions.push(`a.account_type = '${accountType}'`);
            } else {
                conditions.push(`a.scheme_type = '${accountType}'`);
            }
            // conditions.push(`tr.created_at < '${asOnDate}'`);
            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            const sql = `
                SELECT
                    a.id,
                    a.AccountNumber AS related_account,
                    a.created_at AS account_created_at,
                    m.name AS member_name,
                    m.FatherName AS father_name,
                    m.PermanentAddress AS permanent_address,
                    m.PhoneNos AS phone_no,
                    a.scheme_name,
                    a.MaturedStatus,
                    COALESCE(
                        COALESCE(a.OpeningBalanceCr + ts.total_credit, 0) -
                        COALESCE(a.OpeningBalanceDr + ts.total_debit, 0),
                        0
                    ) AS closing_balance_of_account
                FROM
                    accounts AS a
                JOIN
                    members AS m ON m.id = a.member_id
                LEFT JOIN
                    (
                        SELECT
                            tr.account_id,
                            SUM(tr.amountCr) AS total_credit,
                            SUM(tr.amountDr) AS total_debit
                        FROM
                            transaction_row AS tr
                        WHERE
                            tr.created_at < '${asOnDate}'
                        GROUP BY
                            tr.account_id
                    ) AS ts ON ts.account_id = a.id
                WHERE
                    a.created_at <= '${asOnDate}'
                    AND a.DefaultAC = false
                    ${accountConditions}
                HAVING
                    closing_balance_of_account <> 0    
                    
                    `;
            // LIMIT ${limit} OFFSET ${offset}

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            const accountCount = await this.sequelize.query(
                `select count(*) As total_accounts from accounts a WHERE 1=1 ${accountConditions} AND a.created_at  <= '${asOnDate}'`,
                {
                    type: QueryTypes.SELECT,
                },
            );

            // Query to get the total closing_balance_of_account for all rows
            const totalClosingBalanceSql = `
                SELECT 
                    SUM(COALESCE(
                        COALESCE(a.OpeningBalanceCr + ts.total_credit, 0) -
                        COALESCE(a.OpeningBalanceDr + ts.total_debit, 0),
                        0
                    )) AS total_closing_balance_of_account
                FROM 
                    accounts AS a
                LEFT JOIN 
                    (
                        SELECT
                            tr.account_id,
                            SUM(tr.amountCr) AS total_credit,
                            SUM(tr.amountDr) AS total_debit
                        FROM
                            transaction_row AS tr
                        WHERE
                            tr.created_at < '${asOnDate}'
                        GROUP BY
                            tr.account_id
                    ) AS ts ON ts.account_id = a.id
                WHERE
                    a.created_at <= '${asOnDate}'
                    ${accountConditions}
            `;

            const totalClosingBalance = await this.sequelize.query(
                totalClosingBalanceSql,
                {
                    type: QueryTypes.SELECT,
                },
            );
            console.log('accountCount', accountCount);
            return {
                count: (accountCount[0] as any).total_accounts,
                // count: data.length,
                rows: data,
                totalClosingBalance:
                    (totalClosingBalance[0] as any)
                        .total_closing_balance_of_account || 0,
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
