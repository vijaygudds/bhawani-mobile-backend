import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { UserDTO } from '../../../../dto/user-token.dto';
import { QueryTypes, Transaction } from 'sequelize';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from 'src/models/Member';
import Agent from 'src/models/Agent';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACSchemeWiseAccountList extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(Account) private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('previous data', previousData);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        const scheme_id = previousData.fetchOptions['scheme_id'];
        const scheme_status = previousData.fetchOptions['scheme_status'];
        const account_status = previousData.fetchOptions['ActiveStatus'];
        const account_type = previousData.fetchOptions['account_type'];
        console.log('account_type', from_date);
        console.log('from', from_date);
        console.log('to_Date', to_date);
        const conditions = [];
        if (scheme_id) {
            conditions.push(`a.scheme_id = ${scheme_id}`);
        }
        if (from_date !== null || to_date !== null) {
            conditions.push(
                `a.created_at BETWEEN '${from_date}' AND '${to_date} 23:59:59'`,
            );
        }
        if (account_status !== 'All') {
            conditions.push(`a.ActiveStatus = ${account_status}`);
        }
        if (scheme_status !== 'All') {
            conditions.push(
                `JSON_EXTRACT(a.scheme_json, '$.ActiveStatus') = ${scheme_status}`,
            );
        }
        if (account_type === 'All') {
            conditions.push(
                `(a.account_type != 'Loan' OR a.scheme_type = 'Loan')`,
            );
        } else if (account_type === 'Loan') {
            conditions.push(`a.scheme_type = '${account_type}'`);
        } else {
            conditions.push(`a.account_type = '${account_type}'`);
        }
        conditions.push(`a.DefaultAC = FALSE`);
        const accountConditions =
            conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '1=1';

        // const accountConditions =
        //     conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const sql = `
            SELECT
                a.scheme_id,
                a.scheme_json->>'$.ActiveStatus' AS scheme_status,
                a.scheme_name,
                a.scheme_json->>'$.ReducingOrFlatRate' AS type,
                COUNT(DISTINCT a.id) AS total_account_count,
                SUM(a.Amount) AS total_amount
            FROM
                accounts AS a
            WHERE
            ${accountConditions}
            GROUP BY a.scheme_id
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
        };

        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
