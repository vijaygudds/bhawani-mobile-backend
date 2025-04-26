import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
// Assuming MyDate is not strictly needed here anymore, but keep if used elsewhere
// import { MyDate } from 'src/helper/my-date';

interface FinancialYearInfo {
    financialYear: string; // e.g., "2023-2024"
    endDate: Date;
    endDateString: string; // Formatted for SQL 'YYYY-MM-DD HH:MM:SS'
    placeholder: string; // e.g., fy_end_date_0
    labelPlaceholder: string; // e.g., fy_label_0
}

@Injectable()
export class ListRunMisAccountYearWiseCountChart extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log(
            `ListRunAccountYearWiseCountChart optimizing query`,
            previousData.fetchOptions,
        );

        // 1. Calculate Financial Year Ranges and End Dates
        const financialYearsInfo: FinancialYearInfo[] =
            this.getFinancialYearsInfo();

        if (financialYearsInfo.length === 0) {
            return []; // No years to process
        }

        // 2. Prepare SQL Query and Replacements
        const latestEndDateString =
            financialYearsInfo[financialYearsInfo.length - 1].endDateString;
        const replacements: { [key: string]: string } = {
            latest_fy_end_date: latestEndDateString,
            // schemeGroup: 'FixedAndMis', // Example: Parameterize if needed
            account_type: 'MIS', // Example: Parameterize if needed
        };
        const unionParts: string[] = [];

        financialYearsInfo.forEach((fy, index) => {
            const balanceAlias = `balance_fy${index}`;
            replacements[fy.placeholder] = fy.endDateString;
            replacements[fy.labelPlaceholder] = fy.financialYear;

            // Add part for the UNION ALL
            unionParts.push(`
                SELECT
                    :${fy.labelPlaceholder} as year,
                    abpy.account_type,
                    COUNT(CASE WHEN abpy.${balanceAlias} != 0 THEN abpy.id ELSE NULL END) AS accountCount,
                    SUM(CASE WHEN abpy.${balanceAlias} < 0 THEN ABS(abpy.${balanceAlias}) ELSE 0 END) AS totalDr,
                    SUM(CASE WHEN abpy.${balanceAlias} > 0 THEN abpy.${balanceAlias} ELSE 0 END) AS totalCr,
                    SUM(CASE WHEN abpy.${balanceAlias} != 0 THEN ABS(abpy.${balanceAlias}) ELSE 0 END) AS finalBalance -- Sum of absolute non-zero balances
                FROM AccountBalancesPerYear abpy
                WHERE abpy.${balanceAlias} != 0 -- Filter accounts with non-zero balance *for this specific year*
                GROUP BY abpy.account_type
            `);
        });

        // 3. Construct the Full SQL Query
        const sql = this.buildOptimizedQuery(financialYearsInfo, unionParts);

        console.log('Executing Optimized SQL:', sql);
        // console.log('With Replacements:', replacements); // Optional: Log replacements for debugging

        // 4. Execute the Single Query
        const results = await this.sequelize.query(sql, {
            replacements: replacements,
            type: QueryTypes.SELECT,
        });

        // 5. Format Results (Ensure numbers are parsed correctly)
        return this.formatResults(results);
    }

    private getFinancialYearsInfo(): FinancialYearInfo[] {
        const today = new Date();
        const currentMonth = today.getMonth(); // 0-11
        const currentYear = today.getFullYear();

        let currentFinancialYearStart = currentYear;
        // Financial year starts in April (month 3)
        if (currentMonth < 3) {
            currentFinancialYearStart = currentYear - 1;
        }

        const financialYears: FinancialYearInfo[] = [];
        const numberOfYears = 6; // Current + previous 5

        for (let i = numberOfYears - 1; i >= 0; i--) {
            const yearStart = currentFinancialYearStart - i;
            const yearEnd = yearStart + 1;
            // End date is March 31st of the ending year, OR today if it's the current FY and we haven't reached March 31st yet.
            const fyEndDate =
                i === 0 ? today : new Date(yearEnd, 2, 31, 23, 59, 59, 999); // Month is 0-indexed (2 = March)

            // Ensure endDateString format is consistent (YYYY-MM-DD HH:MI:SS)
            const pad = (num: number) => num.toString().padStart(2, '0');
            const endDateString = `${fyEndDate.getFullYear()}-${pad(
                fyEndDate.getMonth() + 1,
            )}-${pad(fyEndDate.getDate())} ${pad(fyEndDate.getHours())}:${pad(
                fyEndDate.getMinutes(),
            )}:${pad(fyEndDate.getSeconds())}`;

            financialYears.push({
                financialYear: `${yearStart}-${yearEnd}`,
                endDate: fyEndDate,
                endDateString: endDateString,
                placeholder: `fy_end_date_${numberOfYears - 1 - i}`, // e.g., fy_end_date_0 for the oldest year
                labelPlaceholder: `fy_label_${numberOfYears - 1 - i}`,
            });
        }
        // Sort chronologically if needed (optional, depends on desired output order)
        // financialYears.sort((a, b) => a.endDate.getTime() - b.endDate.getTime());
        console.log(
            'Calculated Financial Years Info:',
            financialYears.map((fy) => ({
                year: fy.financialYear,
                end: fy.endDateString,
                placeholder: fy.placeholder,
            })),
        );
        return financialYears;
    }

    private buildOptimizedQuery(
        financialYearsInfo: FinancialYearInfo[],
        unionParts: string[],
    ): string {
        // Dynamically create the CASE statements for balance calculation
        const balanceCaseStatements = financialYearsInfo
            .map((fy, index) => {
                const balanceAlias = `balance_fy${index}`;
                return `
                (
                    a.openingBalanceCr - a.openingBalanceDr +
                    COALESCE(SUM(CASE WHEN tr.created_at <= :${fy.placeholder} THEN tr.amountCr ELSE 0 END), 0) -
                    COALESCE(SUM(CASE WHEN tr.created_at <= :${fy.placeholder} THEN tr.amountDr ELSE 0 END), 0)
                ) AS ${balanceAlias}`;
            })
            .join(',\n');

        const sql = `
            WITH RelevantTransactions AS (
                -- Select transactions only once, up to the latest date needed
                SELECT
                    tr.account_id,
                    tr.created_at,
                    tr.amountDr,
                    tr.amountCr
                FROM
                    transaction_row tr
                WHERE
                    tr.created_at <= :latest_fy_end_date -- Use the latest end date
            ),
            AccountBalancesPerYear AS (
                -- Calculate balance for each account at the end of *each* specified financial year
                SELECT
                    a.id,
                    a.account_type,
                    a.openingBalanceCr,
                    a.openingBalanceDr,
                    ${balanceCaseStatements} -- Inject dynamic balance calculations here
                FROM
                    accounts a
                LEFT JOIN RelevantTransactions tr ON a.id = tr.account_id
                WHERE
                    a.account_type = :account_type -- Filter accounts efficiently
                GROUP BY
                    a.id, a.account_type, a.openingBalanceCr, a.openingBalanceDr
            )
            -- Combine results for each year using UNION ALL
            ${unionParts.join('\nUNION ALL\n')}
            -- Final ordering
            ORDER BY
                year, account_type;
        `;
        return sql;
    }

    private formatResults(rawData: any[]): any[] {
        // Ensure numeric types are correct
        return rawData.map((row) => ({
            account_type: row.account_type,
            year: row.year,
            accountCount: parseInt(row.accountCount || '0', 10), // Ensure integer
            totalDr: parseFloat(row.totalDr || '0'),
            totalCr: parseFloat(row.totalCr || '0'),
            finalBalance: parseFloat(row.finalBalance || '0'),
        }));
    }
}
