import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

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
            const asOnDate =
                new MyDate(previousData.fetchOptions['till_date']).toString() +
                ' 23:59:59';
            const accountType = previousData.fetchOptions['account_type'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
            const MaturedStatus = previousData.fetchOptions['MaturedStatus'];

            const conditions = [];

            if (ActiveStatus !== 'All') {
                conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
            }
            if (MaturedStatus !== 'All') {
                conditions.push(`a.MaturedStatus = ${MaturedStatus}`);
            }

            if (accountType) {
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
                    (a.OpeningBalanceCr + IFNULL(SUM(tr.amountCr), 0)) -
                    (a.OpeningBalanceDr + IFNULL(SUM(tr.amountDr), 0)),
                    0
                ) AS closing_balance_of_account
            FROM
                accounts AS a
            JOIN members AS m ON m.id = a.member_id
            LEFT JOIN (
                SELECT
                    account_id,
                    SUM(amountCr) AS amountCr,
                    SUM(amountDr) AS amountDr
                FROM
                    transaction_row
                WHERE
                    created_at < '${asOnDate}'
                GROUP BY
                    account_id
            ) AS tr ON tr.account_id = a.id
            ${accountConditions}
            GROUP BY
                a.id
        `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                // limit: previousData.fetchOptions.limit,
                // offset: previousData.fetchOptions.offset,
            });

            //     const sumSql = `
            //     SELECT
            //         SUM(at.tds) AS total_tds,
            //         SUM(at.net_commission) AS total_net_commission,
            //         SUM(at.total_commission) AS commission_total,
            //         SUM(at.gst) AS total_gst
            //     FROM
            //         agent_tds AS at
            //     JOIN accounts AS a ON a.id = at.related_account_id
            //     ${accountConditions}
            // `;

            //     const sumData = await this.sequelize.query(sumSql, {
            //         type: QueryTypes.SELECT,
            //     });

            return {
                count: data.length,
                rows: data,
                // sumRows: sumData[0],
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
