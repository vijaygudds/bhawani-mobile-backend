import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunAccountAmountWiseChart extends BaseHook {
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
                    SELECT
                            a.SchemeGroup,
                            SUM(
                                COALESCE(tr.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0)
                            ) AS totalDr,
                            SUM(
                                COALESCE(tr.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)
                            ) AS totalCr,
                             ABS(SUM(COALESCE(tr.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)) - 
                                SUM(COALESCE(tr.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0))) AS finalBalance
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
                                tr.created_at <= '${toDate} 23:59:59'
                                
                                AND tr.balance_sheet_id = 1
                            GROUP BY
                                tr.account_id
                        ) tr ON a.id = tr.account_id
                       -- JOIN balance_sheet bs ON JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.balance_sheet_id')) = bs.id
                        WHERE
                            
                            a.scheme_json->>'$.balance_sheet_id' = 1
                            AND a.scheme_type NOT IN ('Default','Loan')
                        GROUP BY
                            a.SchemeGroup
                        HAVING
                            finalBalance != 0   
                        ORDER BY
                            a.SchemeGroup  
                        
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
