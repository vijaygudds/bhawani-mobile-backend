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
export class LACDuesToReceivedList extends BaseHook {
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
        const to_date_added = new MyDate(previousData.fetchOptions['to_date'])
            .addDays(1)
            .toString();
        const agent_id = previousData.fetchOptions['agent_id'];
        let account_type = previousData.fetchOptions['account_type'];
        console.log('account_type', account_type);
        // throw new Error('account_type');
        if (!account_type) {
            account_type = ['DDS', 'Recurring'];
        } else {
            account_type = [account_type];
        }
        console.log('account_type', account_type);
        const conditions = [];
        if (agent_id) {
            conditions.push(`a.agent_id = ${agent_id}`);
        }
        if (account_type && account_type.length > 0) {
            conditions.push(
                `a.account_type IN ('${account_type.join("','")}')`,
            );
        }
        const accountConditions =
            conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '';
        // const accountConditions =
        //     conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const sql = `
            SELECT
                a.AccountNumber,
               -- a.MaturedStatus,
                (SELECT name FROM members WHERE members.id = a.member_id) AS member,
                (SELECT member_no FROM members WHERE members.id = a.member_id) AS MemberNo,
                (SELECT PhoneNos FROM members WHERE members.id = a.member_id) AS PhoneNos,
                (SELECT CurrentAddress FROM members WHERE members.id = a.member_id) AS Address,
                (SELECT name FROM members WHERE members.id = ag.member_id) AS agent,
                
                (
                    SELECT MAX(pr.DueDate)
                    FROM premiums pr
                    WHERE pr.account_id = a.id
                ) AS last_premium,
                (
                    SELECT COUNT(pr.id)
                    FROM premiums pr
                    WHERE pr.account_id = a.id
                    AND pr.DueDate >= '${from_date}'
                    AND pr.DueDate <= '${to_date}'
                    AND (pr.PaidOn IS NULL OR pr.PaidOn > '${to_date}')
                    ) AS due_premium_count,
                    (
                        SELECT MAX(pr.Amount)
                        FROM premiums pr
                        WHERE pr.account_id = a.id
                    ) AS premium_amount,
                (
                    SELECT SUM(pr.Amount)
                    FROM premiums pr
                    WHERE pr.account_id = a.id
                    AND pr.DueDate >= '${from_date}'
                    AND pr.DueDate <= '${to_date}'
                    AND (pr.PaidOn IS NULL OR pr.PaidOn > '${to_date}')
                ) AS total
            FROM
                accounts AS a
            LEFT JOIN agents ag ON ag.id = a.agent_id
            LEFT JOIN members m ON m.id = a.member_id
            WHERE
                ${accountConditions} AND a.DefaultAC = FALSE AND a.ActiveStatus = TRUE
                AND (
                    SELECT COUNT(pr.id)
                    FROM premiums pr
                    WHERE pr.account_id = a.id
                    AND pr.DueDate >= '${from_date}'
                    AND pr.DueDate <= '${to_date}'
                    AND (pr.PaidOn IS NULL OR pr.PaidOn > '${to_date}')
                ) > 0
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        // Sum the total and premium_amount fields
        const sumSql = `
            SELECT 
                SUM(total) AS total_sum,
                SUM(premium_amount) AS premium_amount_sum
            FROM (
                SELECT
                    (
                        SELECT SUM(pr.Amount)
                        FROM premiums pr
                        WHERE pr.account_id = a.id
                        AND pr.DueDate >= '${from_date}'
                        AND pr.DueDate <= '${to_date}'
                        AND (pr.PaidOn IS NULL OR pr.PaidOn > '${to_date}')
                    ) AS total,
                    (
                        SELECT MAX(pr.Amount)
                        FROM premiums pr
                        WHERE pr.account_id = a.id
                    ) AS premium_amount
                FROM
                    accounts AS a
                WHERE
                    ${accountConditions} AND a.DefaultAC = FALSE AND a.ActiveStatus = TRUE
                    AND (
                        SELECT COUNT(pr.id)
                        FROM premiums pr
                        WHERE pr.account_id = a.id
                        AND pr.DueDate >= '${from_date}'
                        AND pr.DueDate <= '${to_date}'
                        AND (pr.PaidOn IS NULL OR pr.PaidOn > '${to_date}')
                    ) > 0
            ) AS subquery
        `;

        const sumData = await this.sequelize.query(sumSql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
            sumRows: sumData[0],
        };

        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
