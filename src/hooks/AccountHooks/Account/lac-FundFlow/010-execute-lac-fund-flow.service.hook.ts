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
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACFundFlowReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        // Parse dates using MyDate class
        const fromDate = new MyDate(previousData.fetchOptions['from_date']);
        const toDate = new MyDate(previousData.fetchOptions['to_date']);
        console.log('From Date:', fromDate.toString(false));
        console.log('To Date:', toDate.toString(false));

        let account_type = previousData.fetchOptions['account_type'];
        const mode = previousData.fetchOptions['mode'];
        const report_type = previousData.fetchOptions['report_type'];
        const defaultAccountTypes = ['Recurring', 'DDS', 'FD', 'MIS'];
        const toDateWithEndTime = new Date(toDate.getDate());
        toDateWithEndTime.setHours(23, 59, 59, 999);
        // Generate array of months between from_date and to_date
        const monthRanges = [];
        let currentDate = new MyDate(fromDate.getDate()); // Start from the `fromDate` month
        const endDate = new MyDate(toDateWithEndTime); // End at the `toDate`

        while (currentDate.isSmallerThan(endDate)) {
            const year = currentDate.getFullYear();
            const month = currentDate.getMonth();

            // Get first and last day of the current month
            const firstDay = new Date(year, month, 2); // add 2 days in second from date to received second month 1 day
            const lastDay = new Date(year, month + 1, 0);

            // Adjust the range boundaries to respect `fromDate` and `toDate`
            const rangeStart = currentDate.isSameMonthAs(fromDate)
                ? fromDate.getDate() // Start from `fromDate` for the first month
                : firstDay;

            const rangeEnd = currentDate.isSameMonthAs(toDate)
                ? toDateWithEndTime // End at `toDate` for the last month
                : new Date(lastDay.setHours(23, 59, 59, 999)); // Full month otherwise

            // Add the range to the array
            const monthName = firstDay
                .toLocaleString('default', { month: 'short' })
                .toUpperCase();
            const yearSuffix = year.toString().slice(-2);

            monthRanges.push({
                columnName: `${monthName}_${yearSuffix}`,
                startDate: rangeStart.toISOString().split('T')[0],
                endDate: rangeEnd.toISOString().split('T')[0] + ' 23:59:59',
            });

            // Move to the first day of the next month
            console.log('currentDate before:', currentDate);
            currentDate = new MyDate(new Date(year, month + 1, 1));
            console.log('currentDate: after', currentDate);
        }

        console.log('Generated Month Ranges:', monthRanges);

        // Fetch loan account types from configuration
        // const loanAccountTypes = await this.configModel.findAll({
        //     attributes: ['config_value'],
        //     where: { config_key: 'ACCOUNT_TYPE' },
        // });

        // const loanType = loanAccountTypes.flatMap((config) => {
        //     if (Array.isArray(config.config_value)) {
        //         return config.config_value.map(
        //             (item: { value: string }) => item.value,
        //         );
        //     }
        //     return [];
        // });

        // // Handle account_type logic
        // if (
        //     account_type === 'All' ||
        //     (Array.isArray(account_type) && account_type.length === 0)
        // ) {
        //     account_type = [...defaultAccountTypes, ...loanType];
        // } else if (account_type === 'Loan') {
        //     account_type = loanType;
        // } else if (typeof account_type === 'string') {
        //     account_type = [account_type];
        // }
        const depositInwardTransactionType = [9, 4, 10, 20];
        const depositOutwardTransactionType = [5, 24, 25, 26, 9];
        const loanInwardTransactionType = [18];
        const loanOutwardTransactionType = [18];
        const allInwardTransactiontype = [9, 4, 10, 20, 18];
        const allOutwardTransactiontype = [
            5, 24, 25, 26, 9, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82,
            83, 84, 86, 87,
        ];
        let transactionType = [];
        if (account_type !== 'All') {
            if (account_type === 'Deposit' && report_type === 'Inward') {
                transactionType = depositInwardTransactionType;
            } else if (
                account_type === 'Deposit' &&
                report_type === 'Outward'
            ) {
                transactionType = depositOutwardTransactionType;
            } else if (account_type === 'Loan' && report_type === 'Inward') {
                transactionType = loanInwardTransactionType;
            } else if (account_type === 'Loan' && report_type === 'Outward') {
                transactionType = loanOutwardTransactionType;
            } else {
                // Adjust the fallback to a sensible default, e.g., an empty array
                transactionType = [];
            }
        } else if (account_type === 'All' && report_type === 'Inward') {
            transactionType = allInwardTransactiontype;
        } else if (account_type === 'All' && report_type === 'Outward') {
            transactionType = allOutwardTransactiontype;
        }

        const conditions = [];

        if (mode === 'Bank') {
            conditions.push(`a.SchemeGroup ='Bank Accounts'`);
        } else if (mode === 'Cash') {
            conditions.push(`a.SchemeGroup = 'Cash Account'`);
        } else {
            conditions.push(
                `a.SchemeGroup IN ('Cash Account','Bank Accounts')`,
            );
        }

        const accountConditions =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

        // Generate dynamic month columns
        const monthColumns = monthRanges.map((range) => {
            return report_type === 'Inward'
                ? `SUM(CASE WHEN tr.created_at BETWEEN '${
                      range.startDate
                  }' AND '${
                      range.endDate
                  }' AND tr.transaction_type_id IN (${transactionType.join(
                      ',',
                  )}) THEN tr.amountDr ELSE 0 END) as "${
                      range.columnName
                  }_amount"`
                : `SUM(CASE WHEN tr.created_at BETWEEN '${
                      range.startDate
                  }' AND '${
                      range.endDate
                  }' AND tr.transaction_type_id IN (${transactionType.join(
                      ',',
                  )}) THEN tr.amountCr ELSE 0 END) as "${
                      range.columnName
                  }_amount"`;
        });
        const totalAmountColumn =
            report_type === 'Inward'
                ? `SUM(CASE WHEN tr.created_at BETWEEN '${fromDate.toString()}' AND '${
                      toDateWithEndTime.toISOString().split('T')[0]
                  } 23:59:59' AND tr.transaction_type_id IN(9, 4, 10, 20, 18) THEN tr.amountDr ELSE 0 END) as total_amount`
                : `SUM(CASE WHEN tr.created_at BETWEEN '${fromDate.toString()}' AND '${
                      toDateWithEndTime.toISOString().split('T')[0]
                  } 23:59:59' AND tr.transaction_type_id IN(5, 24, 25, 26, 9) THEN tr.amountCr ELSE 0 END) as total_amount`;

        // Generate sum columns for total
        const sql = `
                SELECT 
                    b.name as branch_name,
                    ${monthColumns.join(',\n        ')},
                    ${totalAmountColumn}
                    
                FROM 
                    accounts a
                    LEFT JOIN branches b ON b.id = a.branch_id
                    LEFT JOIN transaction_row tr ON a.id = tr.account_id
                WHERE 
                    tr.created_at BETWEEN '${fromDate.toString()}' AND '${
                        toDateWithEndTime.toISOString().split('T')[0]
                    } 23:59:59'
                    ${accountConditions}
                GROUP BY 
                    b.name
                ORDER BY 
                    b.name
        `;
        // console.log('Generated SQL Query:', sql);

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });
        // Modify this part to append '_sum' dynamically to the month columns
        const monthColumnsWithSum = monthColumns.map((column) => {
            return column.replace(/ as "(.*)"/, ' as "$1_sum"'); // Add '_sum' to the alias
        });

        const sumSql = `
            SELECT 
                    ${monthColumnsWithSum.join(',\n        ')},
                    ${totalAmountColumn}_sums
                    
                FROM 
                    accounts a
                    LEFT JOIN transaction_row tr ON a.id = tr.account_id
                WHERE 
                    tr.created_at BETWEEN '${fromDate.toString()}' AND '${
                        toDateWithEndTime.toISOString().split('T')[0]
                    } 23:59:59'
                    ${accountConditions}
        `;

        const sumData = await this.sequelize.query(sumSql, {
            type: QueryTypes.SELECT,
        });

        // console.log('Query Result:', data);

        return {
            count: data.length,
            rows: data,
            totals: sumData[0],
        };
    }
}
