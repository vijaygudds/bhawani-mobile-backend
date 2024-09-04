import { Injectable } from '@nestjs/common';
// import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { FindOptions, QueryTypes, Transaction } from 'sequelize';
import { ILACAfter } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { AccountService } from 'src/account/account.service';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { Member } from 'src/models/Member';
interface ReportRow {
    sum_inactive_rd_account_amount: number;
    // Add other fields if necessary
}
@Injectable()
export class LACDepositDuesToGiveAddSums extends BaseHook {
    constructor(
        @InjectModel(RDAccount) private rdAccountModel: typeof RDAccount,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: ILACAfter<Member>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('transaction', previousData);
        // throw new Error('previousData');
        const to_date = previousData.user.workingDate.toString() + ' 23:59:59';
        // const toDate = previousData.user.workingDate.addDays(1).toString();
        const { limit, offset } = previousData.fetchOptions as any;
        const sql: string = `
                SELECT 
                    m.name as member,
                    m.member_no,
                    m.PermanentAddress,
                    m.PhoneNos,
                    COUNT(CASE WHEN a.account_type = 'Recurring' AND a.ActiveStatus = false AND a.created_At <= '${to_date}' THEN 1 END) AS inactive_rd_account_count,
                    COUNT(CASE WHEN a.account_type = 'Recurring' AND a.ActiveStatus = true AND a.created_At <= '${to_date}' THEN 1 END) AS active_rd_account_count,
                    MAX(CASE WHEN a.account_type = 'Recurring' AND a.ActiveStatus = false AND a.created_At <= '${to_date}' THEN a.AccountNumber END) AS last_rd_Account,
                    SUM(CASE WHEN a.account_type = 'Recurring' AND a.ActiveStatus = false AND a.created_At <= '${to_date}' THEN a.Amount ELSE 0 END) AS sum_inactive_rd_account_amount
                FROM 
                    members m
                LEFT JOIN 
                    accounts a ON m.id = a.member_id
                WHERE 
                    m.is_active = true
                    AND m.is_defaulter = false
                GROUP BY 
                    m.id
                HAVING 
                    inactive_rd_account_count > 0
                    AND active_rd_account_count = 0
                LIMIT ${limit}
            OFFSET ${offset}    
            `;

        // const data = await this.sequelize.query(sql, {
        //     type: QueryTypes.SELECT,
        //     transaction, // Ensure the transaction is passed to maintain atomicity
        // });
        const data: ReportRow[] = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });
        // Calculate total sums
        const totalSums = data.reduce(
            (acc, row) => {
                acc.sum_inactive_rd_account_amount +=
                    Number(row.sum_inactive_rd_account_amount) || 0;
                return acc;
            },
            {
                sum_inactive_rd_account_amount: 0,
            },
        );

        return {
            count: data.length,
            rows: data,
            totals: totalSums,
        };

        return previousData;
    }
}
