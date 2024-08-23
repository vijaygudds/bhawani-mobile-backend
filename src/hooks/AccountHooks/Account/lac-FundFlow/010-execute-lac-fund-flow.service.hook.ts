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
export class LACFundFlowReport extends BaseHook {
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
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const account_type = previousData.fetchOptions['account_type'];
        console.log('account_type', account_type);
        const conditions = [];
        if (account_type != 'All') {
            conditions.push(`a.account_type = '${account_type}'`);
        }
        let drType = [];
        const crType = [9, 4, 10, 20];
        if (account_type === 'FD' && account_type === 'MIS') {
            drType = [5, 24, 25, 26, 9];
        } else {
            drType = [5, 24, 25, 26];
        }

        // conditions.push(
        //     `tr.created_at BETWEEN '${from_date}' AND '${to_date}'`,
        // );

        const accountConditions =
            conditions.length > 0 ? ` AND ${conditions.join(' AND ')}` : '';

        // const accountConditions =
        //     conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '1=1';

        // const accountConditions =
        //     conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const sql = `
                SELECT
                    a.id,
                    a.AccountNumber,
                    a.ActiveStatus,
                    CONCAT(m.name, ' [', m.member_no, ']') AS member,
                    m.PanNo,
                    CONCAT(
                        'BCCSAG ',  -- Prefix added here
                        ag.code_no, ' ',
                        (SELECT name FROM members WHERE members.id = ag.member_id), ' [',
                        (SELECT member_no FROM members WHERE members.id = ag.member_id), '] :: ',
                        (SELECT CurrentAddress FROM members WHERE members.id = ag.member_id)
                    ) AS agent,
                    SUM(CASE WHEN tr.transaction_type_id IN (${drType.join(
                        ', ',
                    )}) AND tr.account_id = a.id THEN tr.amountDr ELSE 0 END) AS out_flow,
                    SUM(CASE WHEN tr.transaction_type_id IN (${crType.join(
                        ', ',
                    )}) AND tr.account_id = a.id THEN tr.amountCr ELSE 0 END) AS in_flow
                FROM
                    accounts AS a
                LEFT JOIN agents ag ON ag.id = a.agent_id
                LEFT JOIN members m ON m.id = a.member_id
                LEFT JOIN transaction_row tr ON a.id = tr.account_id
                WHERE
                    tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    ${accountConditions}
                    AND a.scheme_type != 'Loan'
                GROUP BY 
                    a.id
            `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        // const totalBalanceSql = `
        //     SELECT
        //         SUM(a.CurrentBalanceCr - a.CurrentBalanceDr) AS total_balance
        //     FROM
        //         accounts AS a
        //     WHERE
        //         ${accountConditions}
        //         AND a.DefaultAC = FALSE
        //         AND a.scheme_type != 'Loan'
        //         AND a.maturity_date BETWEEN '${from_date}' AND '${to_date}'
        //         AND (a.CurrentBalanceCr - a.CurrentBalanceDr) != 0
        // `;

        // const totalBalanceResult = (await this.sequelize.query(
        //     totalBalanceSql,
        //     {
        //         type: QueryTypes.SELECT,
        //     },
        // )) as { total_balance: number }[]; // Type assertion

        // const totalBalance = totalBalanceResult[0]?.total_balance || 0;

        return {
            count: data.length,
            rows: data,
            // totalBalance,
        };

        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
