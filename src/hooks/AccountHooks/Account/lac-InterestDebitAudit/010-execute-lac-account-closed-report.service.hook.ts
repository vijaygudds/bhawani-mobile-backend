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
export class LACAccountInterestPaidOnRelatedAccountReport extends BaseHook {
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
        // if (account_type != 'All') {
        //     conditions.push(`a.account_type = '${account_type}'`);
        // }

        const accountConditions =
            conditions.length > 0 ? ` AND ${conditions.join(' AND ')}` : '';

        const sql = `
                SELECT
                    a.id,
                    a.AccountNumber,
                    COALESCE(CONCAT(m.name, ' [', m.member_no, ']'), 'No Member') AS member_name,
                    tr_cr.account_id AS credit_account_id,
                    a_cr.AccountNumber AS credit_account,
                    COALESCE(CONCAT(m_cr.name, ' [', m_cr.member_no, ']'), 'No Member') AS credit_member_name,
                   -- a.created_at,
                   -- a.ActiveStatus,
                   -- (a.CurrentBalanceCr - a.CurrentBalanceDr) AS balance,
                    tr.voucher_no,
                    tr.amountDr AS interest_debit,
                    tr.created_at AS transaction_date
                    -- Credit account details
                FROM
                    accounts AS a
                LEFT JOIN members m ON m.id = a.member_id
                LEFT JOIN transaction_row tr ON tr.account_id = a.id
                LEFT JOIN accounts a_tr ON a_tr.id = tr.account_id
                -- Join to get the corresponding credit transaction row
                LEFT JOIN transaction_row tr_cr ON tr_cr.transaction_id = tr.transaction_id 
                    AND tr_cr.amountCr > 0
                LEFT JOIN accounts a_cr ON a_cr.id = tr_cr.account_id
                LEFT JOIN members m_cr ON m_cr.id = a_cr.member_id
                WHERE
                    tr.amountDr > 0
                    AND a_tr.scheme_id = 13
                    AND a_tr.PAndLGroup LIKE 'Interest Paid On Deposit'
                    AND tr.transaction_type_id NOT IN (14, 16, 17, 30, 33, 35)
                    AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND a.ActiveStatus = true
                    ${accountConditions}
                    
                ORDER BY 
                    tr.created_at DESC, a.AccountNumber, tr.voucher_no
            `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
        };
    }
}
