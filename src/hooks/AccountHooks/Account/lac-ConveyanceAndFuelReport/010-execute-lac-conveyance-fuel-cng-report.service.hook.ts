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
import { report } from 'process';

@Injectable()
export class LACConveyanceAndFuelAndCngAndTollTaxReport extends BaseHook {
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
        const account_id = previousData.fetchOptions['account_id'];
        const report_type = previousData.fetchOptions['report_type'];
        const conditions = [];
        if (account_id) {
            conditions.push(`tr.account_id = ${account_id}`);
        }
        let accountTransactionTypeIds: string[] = [];
        let typeCaseStatement = '';
        console.log('report_type', report_type);
        if (report_type === 'ALL') {
            accountTransactionTypeIds = ['42', '44'];
            typeCaseStatement = `
                CASE 
                    WHEN tr.transaction_type_id = 42 THEN 'Conveyance'
                    WHEN tr.transaction_type_id = 44 THEN 'FUEL&CNG / TOLL'
                    ELSE 'Unknown'
                END AS type
            `;
        } else if (report_type === 'Conveyance') {
            accountTransactionTypeIds = ['42'];
            typeCaseStatement = `'Conveyance' AS type`;
        } else if (report_type === 'FUEL&CNG / TOLL') {
            accountTransactionTypeIds = ['44'];
            typeCaseStatement = `'FUEL&CNG / TOLL' AS type`;
        }

        if (accountTransactionTypeIds.length > 0) {
            conditions.push(
                `tr.transaction_type_id IN (${accountTransactionTypeIds.join(
                    ',',
                )})`,
            );
        }

        const trConditions =
            conditions.length > 0 ? ` ${conditions.join(' AND ')}` : '1=1';

        // const accountConditions =
        //     conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const sql = `
            SELECT
                CONCAT(m.name, ' [', m.member_no, ']') AS member,
                a.AccountNumber,
                a.ActiveStatus as active_status,
                ${typeCaseStatement},
                tr.amountCr,
                tr.Narration,
                tr.created_at
            FROM
                transaction_row AS tr
            LEFT JOIN accounts a ON a.id = tr.account_id
            LEFT JOIN members m ON m.id = a.member_id
            WHERE
                ${trConditions}
                AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                AND tr.amountCr != 0
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        const totalBalanceSql = `
            SELECT
                SUM(tr.amountCr) AS total_balance
            FROM
                transaction_row AS tr
            WHERE
                ${trConditions}
                AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                AND tr.amountCr != 0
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
