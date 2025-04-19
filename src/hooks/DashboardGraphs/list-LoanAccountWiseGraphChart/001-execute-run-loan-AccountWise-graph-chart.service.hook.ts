import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunAccountCountWiseChart extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        // const branch_id = (previousData.fetchOptions.where as any).branch_id;
        // const balanceSheetId = (previousData.fetchOptions.where as any)
        //     .balance_sheet_id;
        // const fromDate = (previousData.fetchOptions.where as any).from_date;
        const toDate = (previousData.fetchOptions.where as any).to_date;

        // const a_branchCondition = branch_id
        //     ? `a.branch_id = ${branch_id} AND `
        //     : '';

        // const tr_branchCondition = branch_id
        //     ? `AND tr.branch_id = ${branch_id} `
        //     : '';

        const sqlForSchemeGroup: string = `
                    WITH AccountBalances AS (
                        SELECT
                            a.id,
                            a.SchemeGroup,
                            a.scheme_sub_type,
                            (COALESCE(tr.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)) - 
                            (COALESCE(tr.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS balance
                        FROM
                            accounts a
                        LEFT JOIN (
                            SELECT
                                tr.account_id,
                                SUM(tr.amountDr) AS totalDr,
                                SUM(tr.amountCr) AS totalCr
                            FROM
                                transaction_row tr
                            WHERE
                                tr.created_at <= '${toDate}'
                            GROUP BY
                                tr.account_id
                        ) tr ON a.id = tr.account_id
                        WHERE
                             a.scheme_type NOT IN ('Default','DDS','SavingAndCurrent','FixedAndMis','Recurring')
                    )
                    SELECT
                        scheme_sub_type,
                        SchemeGroup,
                        COUNT(id) AS accountCount,
                        SUM(CASE WHEN balance < 0 THEN ABS(balance) ELSE 0 END) AS totalDr,
                        SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS totalCr,
                        SUM(ABS(balance)) AS finalBalance
                    FROM
                        AccountBalances
                    WHERE
                        balance != 0
                    GROUP BY
                          a.scheme_sub_type   
                       -- a.SchemeGroup   
                        ;
`;

        const SchemeGroupResult = await this.sequelize.query(
            sqlForSchemeGroup,
            {
                type: QueryTypes.SELECT,
            },
        );

        return SchemeGroupResult;
    }
}
