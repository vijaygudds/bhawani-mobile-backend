import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';

@Injectable()
export class LACBankAccountReportAddSums extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const group = previousData.fetchOptions['group'];
        const fromDate = previousData.user.workingDate.toString();
        const toDate = previousData.user.workingDate.addDays(1).toString();
        const branch_id =
            previousData.user.branch_id === 1
                ? undefined
                : previousData.user.branch_id;
        // console.log('branch_id', branch_id);
        // throw new Error('Invalid');
        const sql: string = `
                    SELECT 
                        a.id,
                        a.AccountNumber,
                        a.branch_id,
                        a.Group,
                        a.bank_ifsc,
                        a.OpeningBalanceCr,
                        a.bank_account_limit,
                        a.OpeningBalanceDr,
                        COALESCE(SUM(CASE WHEN tr.created_at < '${fromDate}' THEN tr.amountCr ELSE 0 END), 0) AS SumCrTillFromDate,
                        COALESCE(SUM(CASE WHEN tr.created_at < '${fromDate}' THEN tr.amountDr ELSE 0 END), 0) AS SumDrTillFromDate,
                        COALESCE(SUM(CASE WHEN tr.created_at BETWEEN '${fromDate}' AND '${toDate}' THEN tr.amountCr ELSE 0 END), 0) AS SumCrBetweenDates,
                        COALESCE(SUM(CASE WHEN tr.created_at BETWEEN '${fromDate}' AND '${toDate}' THEN tr.amountDr ELSE 0 END), 0) AS SumDrBetweenDates
                    FROM 
                        accounts a
                    LEFT JOIN 
                        transaction_row tr ON a.id = tr.account_id
                    WHERE 
                        a.Group = '${group}'
                        AND a.ActiveStatus = true
                        ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}
                    GROUP BY 
                        a.id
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

// interface SumData {
//     id: number;
//     OpeningBalanceCrWithTransactions: number;
//     OpeningBalanceDrWithTransactions: number;
//     TotalAmountCrOnDate: number;
//     TotalAmountDrOnDate: number;
// }
