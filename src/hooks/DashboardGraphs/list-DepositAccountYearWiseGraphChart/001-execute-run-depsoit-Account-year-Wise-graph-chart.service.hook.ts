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

        // Calculate current financial year
        const today = new Date();
        const currentMonth = today.getMonth() + 1; // JavaScript months start from 0
        const currentYear = today.getFullYear();

        // Determine the current financial year
        let currentFinancialYearStart = currentYear;
        if (currentMonth < 4) {
            currentFinancialYearStart = currentYear - 1;
        }

        // Generate results for the last 5 financial years plus the current one
        const financialYears = [];
        for (let i = 5; i >= 0; i--) {
            const yearStart = currentFinancialYearStart - i;
            const yearEnd = yearStart + 1;
            financialYears.push({
                financialYear: `${yearStart}-${yearEnd}`,
                endDate:
                    i === 0 ? new Date() : new Date(yearEnd, 2, 31, 23, 59, 59), // March 31st or today for current FY
            });
        }

        // Get data for all financial years
        const allResults = [];
        for (const fy of financialYears) {
            const result = await this.getDataForFinancialYear(
                fy.financialYear,
                fy.endDate,
            );
            allResults.push(...result);
        }

        return allResults;
    }

    private async getDataForFinancialYear(
        financialYear: string,
        endDate: Date,
    ): Promise<any[]> {
        const endDateString = endDate.toISOString().split('T')[0] + ' 23:59:59';

        // Extract the start year from the financial year string
        const startYear = parseInt(financialYear.split('-')[0]);

        // Create start date for this financial year (April 1st)
        const fromDate = new Date(startYear, 3, 1).toISOString().split('T')[0];

        console.log(
            `Processing financial year ${financialYear}: ${fromDate} to ${endDateString}`,
        );

        const sqlForSchemeGroup: string = `
            WITH FinancialYearData AS (
                SELECT
                    a.id,
                    a.SchemeGroup,
                    '${financialYear}' as financialYear,
                    a.openingBalanceCr as OpeningBalanceCr,
                    a.openingBalanceDr as OpeningBalanceDr,
                    COALESCE(tr.totalAmountCr, 0) AS totalAmountCr,
                    COALESCE(tr.totalAmountDr, 0) AS totalAmountDr,
                    ABS(COALESCE(tr.totalAmountCr, 0) + a.openingBalanceCr - COALESCE(tr.totalAmountDr, 0) + a.openingBalanceDr) AS finalBalance
                FROM
                    accounts a
                LEFT JOIN (
                    SELECT
                        tr.account_id,
                        SUM(tr.amountDr) AS totalAmountDr,
                        SUM(tr.amountCr) AS totalAmountCr
                    FROM
                        transaction_row tr
                    WHERE
                        tr.created_at <= '${endDateString}'
                    GROUP BY
                        tr.account_id
                ) tr ON a.id = tr.account_id
                WHERE
                    a.scheme_type = 'Recurring'
                    AND a.SchemeGroup IN ('Recurring')
            )
            SELECT
                SchemeGroup,
                financialYear as year,
                COUNT(id) AS accountCount,
                SUM(CASE WHEN (totalAmountCr + OpeningBalanceCr - totalAmountDr + OpeningBalanceDr) < 0 THEN ABS(totalAmountCr + OpeningBalanceCr - totalAmountDr + OpeningBalanceDr) ELSE 0 END) AS totalDr,
                SUM(CASE WHEN (totalAmountCr + OpeningBalanceCr - totalAmountDr + OpeningBalanceDr) > 0 THEN (totalAmountCr + OpeningBalanceCr - totalAmountDr + OpeningBalanceDr) ELSE 0 END) AS totalCr,
                SUM(finalBalance) AS finalBalance
            FROM
                FinancialYearData
            WHERE
                finalBalance != 0
            GROUP BY
                SchemeGroup, financialYear
            ORDER BY
                SchemeGroup, financialYear;
        `;

        const yearWiseSchemeGroupResult = await this.sequelize.query(
            sqlForSchemeGroup,
            {
                type: QueryTypes.SELECT,
            },
        );

        // Format the data for this financial year
        return this.formatYearWiseData(yearWiseSchemeGroupResult);
    }

    private formatYearWiseData(rawData) {
        // Create an array to store the year-wise data
        const formattedData = [];

        // Process each row and create a separate object for each year's data
        rawData.forEach((row) => {
            formattedData.push({
                SchemeGroup: row.SchemeGroup,
                year: row.year,
                accountCount: row.accountCount,
                totalDr: parseFloat(row.totalDr || 0),
                totalCr: parseFloat(row.totalCr || 0),
                finalBalance: parseFloat(row.finalBalance || 0),
            });
        });

        return formattedData;
    }
}
