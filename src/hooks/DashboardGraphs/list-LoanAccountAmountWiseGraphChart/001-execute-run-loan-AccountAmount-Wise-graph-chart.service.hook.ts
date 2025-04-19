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
                            a.scheme_sub_type,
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
                                
                            GROUP BY
                                tr.account_id
                        ) tr ON a.id = tr.account_id
                        WHERE
                            
                            -- a.scheme_type NOT IN ('Default','DDS','SavingAndCurrent','FixedAndMis','Recurring')
                            a.scheme_type = 'Loan'
                        GROUP BY
                            -- a.SchemeGroup
                           a.scheme_sub_type
                        HAVING
                            finalBalance != 0   
                          
                        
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
