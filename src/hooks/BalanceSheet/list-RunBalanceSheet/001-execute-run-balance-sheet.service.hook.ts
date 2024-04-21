import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';

@Injectable()
export class ListRunBalanceSheet extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }
    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const branch_id = (previousData.fetchOptions.where as any).branch_id;
        const fromDate = (previousData.fetchOptions.where as any).from_date;
        const toDate = (previousData.fetchOptions.where as any).to_date;

        const sqlForNonPandL: string = `
                        SELECT
                          bs.id,
                          bs.name,
                          bs.positive_side,
                          bs.is_pandl,
                          bs.subtract_from,
                          bs.order,
                          bs.show_sub,
                          SUM(
                            COALESCE(tr.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0)
                          ) AS totalDr,
                          SUM(
                            COALESCE(tr.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)
                          ) AS totalCr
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
                              AND tr.branch_id = ${branch_id}
                            GROUP BY
                              tr.account_id
                          ) tr ON a.id = tr.account_id
                          JOIN balance_sheet bs ON a.scheme_json->>'$.balance_sheet_id' = bs.id
                        WHERE
                          a.branch_id = ${branch_id}
                          AND bs.is_pandl = 0
                        GROUP BY
                          bs.id
                        ORDER BY
                          bs.order;


`;
        const nonPandLResults = await this.sequelize.query(sqlForNonPandL, {
            type: QueryTypes.SELECT,
        });

        // Query for is_pandl = 1
        const sqlForPandL = `
                            SELECT
                              bs.id,
                              bs.name,
                              bs.positive_side,
                              bs.is_pandl,
                              bs.subtract_from,
                              bs.order,
                              bs.show_sub,
                              SUM(COALESCE(tr.totalDr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS totalDr,
                              SUM(COALESCE(tr.totalCr, 0) + COALESCE(a.OpeningBalanceCr, 0)) AS totalCr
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
                                  tr.created_at >= '${fromDate}' AND
                                  tr.created_at <= '${toDate} 23:59:59' AND
                                  tr.branch_id = ${branch_id}
                                GROUP BY
                                  tr.account_id
                              ) tr ON a.id = tr.account_id
                              JOIN balance_sheet bs ON a.scheme_json->>'$.balance_sheet_id' = bs.id
                            WHERE
                              a.branch_id = ${branch_id}
                              AND bs.is_pandl = 1
                            GROUP BY
                              bs.id
                            ORDER BY
                              bs.order;
`;
        const pandLResults = await this.sequelize.query(sqlForPandL, {
            type: QueryTypes.SELECT,
        });

        // Merging results
        const mergedResults = [...nonPandLResults, ...pandLResults];

        return mergedResults;
    }
}
