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
import { MyDate } from 'src/helper/my-date';
interface ReportRow {
    sum_inactive_account_amount: number;
    // sum_inactive_rd_account_amount: number;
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
        const report_type = previousData.fetchOptions['report_type'];
        const account_type = previousData.fetchOptions['account_type'];
        const till_Date =
            previousData.user.workingDate.toString() + ' 23:59:59';
        // Initialize from_date
        let from_date: MyDate;
        let to_date: MyDate;
        const defaultAccountTypes = ['Recurring', 'DDS', 'FD', 'MIS'];

        // Determine which account types to include in the query
        let accountTypesToInclude: string[];
        if (account_type === 'All') {
            accountTypesToInclude = defaultAccountTypes;
        } else if (defaultAccountTypes.includes(account_type)) {
            accountTypesToInclude = [account_type];
        } else {
            // Handle invalid account_type
            throw new Error(`Invalid account_type: ${account_type}`);
        }
        console.log('report_type', report_type);
        console.log('account_type', account_type);
        console.log('accountTypesToInclude', accountTypesToInclude);
        // const toDate = previousData.user.workingDate.addDays(1).toString();
        // const { limit, offset } = previousData.fetchOptions as any;
        // Calculate from_date based on report_type
        switch (report_type) {
            case '1 Year':
                from_date = previousData.user.workingDate.addYears(-1);
                to_date = previousData.user.workingDate;
                break;
            case '2 Year':
                from_date = previousData.user.workingDate.addYears(-2);
                to_date = previousData.user.workingDate.addYears(-1);
                break;
            case '3 Year':
                to_date = previousData.user.workingDate.addYears(-2);
                from_date = previousData.user.workingDate.addYears(-3);
                break;
            case 'All':
                // For 'All', from_date will be null in the SQL query
                from_date = null;
                to_date = previousData.user.workingDate;
                break;
            case 'Above':
                from_date = previousData.user.workingDate.addYears(-15);
                to_date = previousData.user.workingDate.addYears(-3);
                break;
        }

        console.log('from_date', from_date);
        console.log('to_date', to_date);
        // const conditions = [];
        // if (branch_id) {
        //     conditions.push(`a.branch_id = ${branch_id}`);
        // }
        // const accountConditions =
        //     conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '1=1';

        const accountTypeCondition = accountTypesToInclude
            .map((type) => `'${type}'`)
            .join(', ');

        const sql: string = `
                 SELECT 
                    m.name as member,
                    m.member_no,
                    m.PermanentAddress,
                    m.PhoneNos,
                    a.account_type,
                    COUNT(CASE WHEN a.account_type IN (${accountTypeCondition}) AND a.ActiveStatus = false 
                            ${
                                from_date
                                    ? `AND a.created_at BETWEEN '${from_date}' AND '${to_date}'`
                                    : `AND a.created_at <= '${to_date}'`
                            } 
                            THEN 1 END) AS inactive_account_count,
                    COUNT(CASE WHEN a.account_type IN (${accountTypeCondition}) AND a.ActiveStatus = true AND a.created_at <= '${till_Date}' THEN 1 END) AS active_account_count,
                    MAX(CASE WHEN a.account_type IN (${accountTypeCondition}) AND a.ActiveStatus = false AND a.created_at <= '${till_Date}' THEN a.AccountNumber END) AS last_Account,
                    SUM(CASE WHEN a.account_type IN (${accountTypeCondition}) AND a.ActiveStatus = false AND a.created_at <= '${till_Date}' THEN a.Amount ELSE 0 END) AS sum_inactive_account_amount
                FROM 
                    members m
                LEFT JOIN 
                    accounts a ON m.id = a.member_id
                WHERE 
                    m.is_active = true AND DefaultAC = false
                    AND m.is_defaulter = false
                    AND a.account_type IN (${accountTypeCondition})
                GROUP BY 
                    m.id, a.account_type
                HAVING 
                    inactive_account_count > 0
                    AND active_account_count = 0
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
                acc.sum_inactive_account_amount +=
                    Number(row.sum_inactive_account_amount) || 0;
                return acc;
            },
            {
                sum_inactive_account_amount: 0,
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
