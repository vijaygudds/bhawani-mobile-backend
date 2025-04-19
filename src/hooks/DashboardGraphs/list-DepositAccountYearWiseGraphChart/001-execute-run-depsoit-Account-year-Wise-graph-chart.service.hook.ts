import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class ListRunAccountYearWiseCountChart extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log(
            `ListRunAccountYearWiseCountChart`,
            previousData.fetchOptions,
        );
        const fromDate = new MyDate(
            previousData.fetchOptions.where['from_date'],
        )
            .getFinancialYear('start')
            .toString();
        const toDate =
            new MyDate(previousData.fetchOptions.where['to_date'])
                .getFinancialYear('end')
                .toString() + ' 23:59:59';
        // const fromDate = new MyDate(
        //     previousData.fetchOptions.where['from_date'],
        // )
        //     .firstDateOfMonth()
        //     .toString();
        // const toDate =
        //     new MyDate(previousData.fetchOptions.where['to_date'])
        //         .lastDateOfMonth()
        //         .toString() + ' 23:59:59';

        // Get the year range from the dates
        const startYear = new MyDate(fromDate).getFullYear();
        const endYear = new MyDate(toDate).getFullYear();

        // Prepare the SQL query with year-wise grouping
        const sqlForSchemeGroup: string = `
            WITH AccountBalances AS (
                SELECT
                    a.id,
                    a.SchemeGroup,
                    YEAR(a.created_at) as creationYear,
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
                        tr.created_at BETWEEN '${fromDate}' AND '${toDate}'
                    GROUP BY
                        tr.account_id
                ) tr ON a.id = tr.account_id
                WHERE
                   -- AND a.scheme_type NOT IN ('Default','Loan')
                   a.scheme_type = 'Recurring'
                    AND a.created_at BETWEEN '${fromDate}' AND '${toDate}'
            )
            SELECT
                SchemeGroup,
                creationYear,
                COUNT(id) AS accountCount,
                SUM(CASE WHEN balance < 0 THEN ABS(balance) ELSE 0 END) AS totalDr,
                SUM(CASE WHEN balance > 0 THEN balance ELSE 0 END) AS totalCr,
                SUM(ABS(balance)) AS finalBalance
            FROM
                AccountBalances
            -- WHERE
            --     balance != 0
            GROUP BY
                SchemeGroup, creationYear
            ORDER BY
                SchemeGroup, creationYear;
        `;

        const yearWiseSchemeGroupResult = await this.sequelize.query(
            sqlForSchemeGroup,
            {
                type: QueryTypes.SELECT,
            },
        );

        // Transform the data to have separate objects for each year
        const formattedResult = this.formatYearWiseData(
            yearWiseSchemeGroupResult,
        );

        return formattedResult;
    }

    private formatYearWiseData(rawData) {
        // Create an array to store the year-wise data
        const formattedData = [];

        // Process each row and create a separate object for each year's data
        rawData.forEach((row) => {
            formattedData.push({
                SchemeGroup: row.SchemeGroup,
                year: row.creationYear,
                accountCount: row.accountCount,
                totalDr: parseFloat(row.totalDr || 0),
                totalCr: parseFloat(row.totalCr || 0),
                finalBalance: parseFloat(row.finalBalance || 0),
            });
        });

        return formattedData;
    }
}
