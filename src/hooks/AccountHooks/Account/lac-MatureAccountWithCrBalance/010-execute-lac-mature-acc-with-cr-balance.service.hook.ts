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
export class LACMatureAccountWithCRBalance extends BaseHook {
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
        const agent_id = previousData.fetchOptions['agent_id'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const member_id = previousData.fetchOptions['member_id'];
        const account_type = previousData.fetchOptions['account_type'];
        console.log('account_type', account_type);
        const conditions = [];
        if (agent_id) {
            conditions.push(`a.agent_id = ${agent_id}`);
        }
        if (member_id) {
            conditions.push(`a.member_id = ${member_id}`);
        }
        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }
        if (account_type != 'All') {
            conditions.push(`a.account_type = '${account_type}'`);
        }
        const accountConditions =
            conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '1=1';

        // const accountConditions =
        //     conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const sql = `
            SELECT
                a.AccountNumber,
                sl.AccountNumber AS loan_against_deposit,
                a.ActiveStatus,
                a.scheme_type,
                a.maturity_date,
                m.name AS member,
                a.LockingStatus,
                a.lock_status_changed_reason,
                m.PhoneNos,
                CONCAT(m.name, ' [', m.member_no, ']') AS member,
                m.FatherName,
                COALESCE(NULLIF(m.CurrentAddress, ''), m.PermanentAddress) AS CurrentAddress,
                m.landmark,
                CONCAT(
                    'BCCSAG ',  -- Prefix added here
                    ag.code_no, ' ',
                    (SELECT name FROM members WHERE members.id = ag.member_id), ' [',
                    (SELECT member_no FROM members WHERE members.id = ag.member_id), '] :: ',
                    (SELECT CurrentAddress FROM members WHERE members.id = ag.member_id)
                ) AS agent,
                 (SELECT PhoneNos FROM members WHERE members.id = ag.member_id) AS agent_phone,
                (a.CurrentBalanceCr - a.CurrentBalanceDr) As balance
            FROM
                accounts AS a
            LEFT JOIN agents ag ON ag.id = a.agent_id
            LEFT JOIN members m ON m.id = a.member_id
            LEFT JOIN accounts sl ON sl.id = a.LoanAgainstAccount_id
            WHERE
            ${accountConditions}
            AND a.DefaultAC = FALSE
            AND a.scheme_type != 'Loan'
            AND a.maturity_date BETWEEN '${from_date}' AND '${to_date}'
            AND (a.CurrentBalanceCr - a.CurrentBalanceDr) != 0
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        const totalBalanceSql = `
            SELECT
                SUM(a.CurrentBalanceCr - a.CurrentBalanceDr) AS total_balance
            FROM
                accounts AS a
            WHERE
                ${accountConditions}
                AND a.DefaultAC = FALSE
                AND a.scheme_type != 'Loan'
                AND a.maturity_date BETWEEN '${from_date}' AND '${to_date}'
                AND (a.CurrentBalanceCr - a.CurrentBalanceDr) != 0
        `;

        const totalBalanceResult = (await this.sequelize.query(
            totalBalanceSql,
            {
                type: QueryTypes.SELECT,
            },
        )) as { total_balance: number }[]; // Type assertion

        const totalBalance = totalBalanceResult[0]?.total_balance || 0;

        return {
            count: data.length,
            rows: data,
            totalBalance,
        };

        // return {
        //     count: data.length,
        //     rows: data,
        // };
    }
}
