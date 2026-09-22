import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACSMMemberDividendReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    //     async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
    //         try {
    //             const dividend_type = previousData.fetchOptions['dividend_type'];
    //             const to_date =
    //                 new MyDate(previousData.fetchOptions['till_date']).toString() +
    //                 ' 23:59:59';

    //             const financialYear = new MyDate(to_date)
    //                 .addYears(-1)
    //                 .getFinancialYear('both');
    //             const financialYearStartDate = financialYear.startDate;

    //             const previousFinancialYearEndDate =
    //                 new MyDate(financialYearStartDate).addDays(-1).toString() +
    //                 ' 23:59:59';
    //             // FULL dividend => hamesha PREVIOUS financial year ki 31-March use hogi
    //             // (chahe till_date kuch bhi ho, e.g. current date 15-09-2026)
    //             let effectiveDate: string;
    //             // let balanceDate: string;
    //             const balanceDate = new MyDate(to_date)
    //                 .addDays(1)
    //                 .getFinancialYear('start');
    //             if (dividend_type === 'full') {
    //                 effectiveDate = previousFinancialYearEndDate;
    //             } else {
    //                 // HALF/other type ke liye abhi till_date use kar rahe hain
    //                 // (yahan apna Sep/Oct split logic aage add kar sakte ho)
    //                 effectiveDate = to_date;
    //             }
    //             console.log('balanceDate', balanceDate);
    //             console.log('dividend_type', dividend_type);
    //             console.log('effectiveDate used in query', effectiveDate);
    //             console.log(
    //                 'RAW till_date from fetchOptions:',
    //                 previousData.fetchOptions['till_date'],
    //             );
    //             console.log('to_date computed:', to_date);
    //             console.log('FY Start:', financialYearStartDate);
    //             console.log(
    //                 'previousFinancialYearEndDate:',
    //                 previousFinancialYearEndDate,
    //             );
    //             // throw new Error('4454');

    //             const query = `
    //     SELECT
    //         a.id,
    //         a.AccountNumber,
    //     --  a.OpeningBalanceCr,
    //     --  a.OpeningBalanceDr,
    //         a.account_type,
    //         a.created_at,
    //         m.id   AS member_id,
    //         m.name AS member_name,
    //         sa.saving_accounts AS saving_account_number,
    //         :dividend_type AS dividend_type,
    //         a.balance
    //     FROM (
    //         SELECT
    //             a.id,
    //             a.AccountNumber,
    //             a.account_type,
    //             a.created_at,
    //             a.member_id,
    //           --  a.OpeningBalanceCr,
    //           --  a.OpeningBalanceDr,
    //             (
    //                 COALESCE(SUM(t.amountCr), 0) + COALESCE(a.OpeningBalanceCr, 0)
    //                 - COALESCE(SUM(t.amountDr), 0) - COALESCE(a.OpeningBalanceDr, 0)
    //             ) AS balance
    //         FROM accounts a
    //         LEFT JOIN transaction_row t
    //             ON t.account_id = a.id
    //            AND t.created_at <= :balanceDate
    //         WHERE a.account_type = 'SM'
    //           AND a.created_at <= :effectiveDate
    //         GROUP BY  a.AccountNumber,  a.created_at, a.member_id, a.OpeningBalanceCr, a.OpeningBalanceDr
    //         HAVING (
    //             COALESCE(SUM(t.amountCr), 0) + COALESCE(a.OpeningBalanceCr, 0)
    //             - COALESCE(SUM(t.amountDr), 0) - COALESCE(a.OpeningBalanceDr, 0)
    //         ) > 0
    //     ) a
    //     JOIN members m ON m.id = a.member_id
    //     LEFT JOIN (
    //         SELECT
    //             member_id,
    //             GROUP_CONCAT(
    //                 CONCAT(AccountNumber, ' (', IF(ActiveStatus = 1, 'Active', 'Inactive'), ')')
    //                 ORDER BY id
    //                 SEPARATOR ', '
    //             ) AS saving_accounts
    //         FROM accounts
    //         WHERE account_type = 'Saving'
    //           AND CAST(scheme_json->>'$.is_security' AS UNSIGNED) = 0
    //           AND scheme_json->'$.is_security' = 0
    //         GROUP BY member_id
    //     ) sa ON sa.member_id = a.member_id
    // `;

    //             const result = await this.sequelize.query(query, {
    //                 replacements: {
    //                     effectiveDate,
    //                     dividend_type,
    //                     balanceDate,
    //                 },
    //                 type: QueryTypes.SELECT,
    //             });
    //             // dedupe by SM account id (id) before summing — kyunki LEFT JOIN sa
    //             // se ek hi account ki multiple rows ban sakti hain
    //             const uniqueBalances = new Map<number, number>();
    //             for (const row of result as any[]) {
    //                 uniqueBalances.set(row.id, Number(row.balance));
    //             }
    //             const totalBalance = [...uniqueBalances.values()].reduce(
    //                 (sum, bal) => sum + bal,
    //                 0,
    //             );

    //             // Datatable format me wrap karo
    //             return {
    //                 rows: result,
    //                 count: result.length,
    //                 totalBalance: totalBalance,
    //                 actions: {}, // ya jo bhi default actions tumhare doosre hooks me hote hain
    //             };
    //         } catch (error) {
    //             console.error('Error executing report:', error.message);
    //             throw error;
    //         }
    //     }
    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const dividend_type = previousData.fetchOptions['dividend_type'];
            const to_date =
                new MyDate(previousData.fetchOptions['till_date']).toString() +
                ' 23:59:59';

            const financialYear = new MyDate(to_date)
                .addYears(-1)
                .getFinancialYear('both');
            const financialYearStartDate = financialYear.startDate;

            const previousFinancialYearEndDate =
                new MyDate(financialYearStartDate).addDays(-1).toString() +
                ' 23:59:59';

            const balanceDateDefault = new MyDate(to_date)
                .addDays(1)
                .getFinancialYear('start');

            // current FY (jisme dividend calculate ho raha hai) - half1/half2 ke liye
            const currentFY = new MyDate(to_date).getFinancialYear('both');
            const fyYear = currentFY.startDate.split('-')[0]; // e.g. "2025"
            const fyYearNext = String(Number(fyYear)); // e.g. "2026"

            // half2 ke liye do checkpoints
            const halfYearCheckDate =
                new MyDate(financialYearStartDate)
                    .addMonths(6)
                    .addDays(-1)
                    .toString() + ' 23:59:59'; // 2025-09-30 23:59:59

            const yearEndCheckDate =
                new MyDate(financialYearStartDate)
                    .addYears(1)
                    .addDays(-1)
                    .toString() + ' 23:59:59'; // 2026-03-31 23:59:59

            let createdFrom: string;
            let createdTo: string;
            let effectiveCheckDate: string; // tr.created_at <= isse compare hoga

            if (dividend_type === 'full') {
                // FULL: koi lower bound nahi, sirf previous FY ka 31-March tak ke accounts
                createdFrom = '1900-01-01';
                createdTo = previousFinancialYearEndDate;
                effectiveCheckDate = balanceDateDefault;
            } else if (dividend_type === 'half1') {
                createdFrom = financialYearStartDate; // 2025-04-01
                createdTo =
                    new MyDate(financialYearStartDate)
                        .addMonths(6)
                        .addDays(-1)
                        .toString() + ' 23:59:59'; // 2025-09-30 23:59:59
                effectiveCheckDate =
                    new MyDate(financialYearStartDate)
                        .addYears(1)
                        .addDays(-1)
                        .toString() + ' 23:59:59'; // 2026-03-31 23:59:59
            } else if (dividend_type === 'half2') {
                createdFrom = '1900-01-01';
                createdTo = previousFinancialYearEndDate; // 2025-03-31 23:59:59
            } else {
                throw new Error(`Invalid dividend_type: ${dividend_type}`);
            }

            console.log('dividend_type', dividend_type);
            console.log('createdFrom', createdFrom, 'createdTo', createdTo);
            console.log('effectiveCheckDate', effectiveCheckDate);
            let query: string;
            if (dividend_type === 'half2') {
                query = `
                    SELECT
                        a.id,
                        a.AccountNumber,
                        a.account_type,
                        a.created_at,
                        m.id   AS member_id,
                        m.name AS member_name,
                        sa.saving_accounts AS saving_account_number,
                        :dividend_type AS dividend_type,
                        a.balance_mid,
                        a.balance_end
                    FROM (
                        SELECT
                            a.id,
                            a.AccountNumber,
                            a.account_type,
                            a.created_at,
                            a.member_id,
                            (
                                COALESCE(SUM(CASE WHEN t.created_at <= :halfYearCheckDate THEN t.amountCr ELSE 0 END), 0)
                                + COALESCE(a.OpeningBalanceCr, 0)
                                - COALESCE(SUM(CASE WHEN t.created_at <= :halfYearCheckDate THEN t.amountDr ELSE 0 END), 0)
                                - COALESCE(a.OpeningBalanceDr, 0)
                            ) AS balance_mid,
                            (
                                COALESCE(SUM(CASE WHEN t.created_at <= :yearEndCheckDate THEN t.amountCr ELSE 0 END), 0)
                                + COALESCE(a.OpeningBalanceCr, 0)
                                - COALESCE(SUM(CASE WHEN t.created_at <= :yearEndCheckDate THEN t.amountDr ELSE 0 END), 0)
                                - COALESCE(a.OpeningBalanceDr, 0)
                            ) AS balance_end
                        FROM accounts a
                        LEFT JOIN transaction_row t
                            ON t.account_id = a.id
                        AND t.created_at <= :yearEndCheckDate
                        WHERE a.account_type = 'SM'
                        AND a.created_at BETWEEN :createdFrom AND :createdTo
                        GROUP BY  a.AccountNumber,  a.created_at, a.member_id, a.OpeningBalanceCr, a.OpeningBalanceDr
                        HAVING balance_mid > 0
                        AND balance_end = 0
                    ) a
                    JOIN members m ON m.id = a.member_id
                    LEFT JOIN (
                        SELECT
                            member_id,
                            GROUP_CONCAT(
                                CONCAT(
                                    AccountNumber,
                                    ' (', IF(ActiveStatus = 1, 'Active', 'Inactive'),
                                    ', Bal: ', (
                                        ((CurrentBalanceCr + OpeningBalanceCr) - (CurrentBalanceDr + OpeningBalanceDr))
                                    ),
                                    ')'
                                )
                                ORDER BY id
                                SEPARATOR ', '
                            ) AS saving_accounts
                        FROM accounts
                        WHERE account_type = 'Saving'
                        -- AND CAST(scheme_json->>'$.is_security' AS UNSIGNED) = 0
                        -- AND scheme_json->'$.is_security' = 0
                        AND COALESCE(JSON_UNQUOTE(scheme_json->'$.is_security'), '0') IN ('0', 'false')
                        GROUP BY member_id
                    ) sa ON sa.member_id = a.member_id
                    `;
            } else {
                query = `
                    SELECT
                        a.id,
                        a.AccountNumber,
                        a.account_type,
                        a.created_at,
                        m.id   AS member_id,
                        m.name AS member_name,
                        sa.saving_accounts AS saving_account_number,
                        :dividend_type AS dividend_type,
                        a.balance
                    FROM (
                        SELECT
                            a.id,
                            a.AccountNumber,
                            a.account_type,
                            a.created_at,
                            a.member_id,
                            (
                                COALESCE(SUM(t.amountCr), 0) + COALESCE(a.OpeningBalanceCr, 0)
                                - COALESCE(SUM(t.amountDr), 0) - COALESCE(a.OpeningBalanceDr, 0)
                            ) AS balance
                        FROM accounts a
                        LEFT JOIN transaction_row t
                            ON t.account_id = a.id
                        AND t.created_at <= :effectiveCheckDate
                        WHERE a.account_type = 'SM'
                        AND a.created_at BETWEEN :createdFrom AND :createdTo
                        GROUP BY  a.AccountNumber,  a.created_at, a.member_id, a.OpeningBalanceCr, a.OpeningBalanceDr
                        HAVING (
                            COALESCE(SUM(t.amountCr), 0) + COALESCE(a.OpeningBalanceCr, 0)
                            - COALESCE(SUM(t.amountDr), 0) - COALESCE(a.OpeningBalanceDr, 0)
                        ) > 0
                    ) a
                    JOIN members m ON m.id = a.member_id
                    LEFT JOIN (
                        SELECT
                            member_id,
                            GROUP_CONCAT(
                                CONCAT(
                                    AccountNumber,
                                    ' (', IF(ActiveStatus = 1, 'Active', 'Inactive'),
                                    ', Bal: ', (
                                        ((CurrentBalanceCr + OpeningBalanceCr) - (CurrentBalanceDr + OpeningBalanceDr))
                                    ),
                                    ')'
                                )
                                ORDER BY id
                                SEPARATOR ', '
                            ) AS saving_accounts
                        FROM accounts
                        WHERE account_type = 'Saving'
                        -- AND CAST(scheme_json->>'$.is_security' AS UNSIGNED) = 0
                        -- AND scheme_json->'$.is_security' = 0
                        AND COALESCE(JSON_UNQUOTE(scheme_json->'$.is_security'), '0') IN ('0', 'false')
                        GROUP BY member_id
                    ) sa ON sa.member_id = a.member_id
                `;
            }
            // const result = await this.sequelize.query(query, {
            //     replacements: {
            //         createdFrom,
            //         createdTo,
            //         effectiveCheckDate,
            //         dividend_type,
            //     },
            //     type: QueryTypes.SELECT,
            // });
            const result = await this.sequelize.query(query, {
                replacements:
                    dividend_type === 'half2'
                        ? {
                              createdFrom,
                              createdTo,
                              halfYearCheckDate,
                              yearEndCheckDate,
                              dividend_type,
                          }
                        : {
                              createdFrom,
                              createdTo,
                              effectiveCheckDate,
                              dividend_type,
                          },
                type: QueryTypes.SELECT,
            });

            // const uniqueBalances = new Map<number, number>();
            // for (const row of result as any[]) {
            //     uniqueBalances.set(row.id, Number(row.balance));
            // }
            // const totalBalance = [...uniqueBalances.values()].reduce(
            //     (sum, bal) => sum + bal,
            //     0,
            // );
            const uniqueBalances = new Map<number, number>();
            const uniqueMidBalances = new Map<number, number>();

            if (dividend_type === 'half2') {
                for (const row of result as any[]) {
                    uniqueBalances.set(row.id, Number(row.balance_end));
                    uniqueMidBalances.set(row.id, Number(row.balance_mid));
                }
            } else {
                for (const row of result as any[]) {
                    uniqueBalances.set(row.id, Number(row.balance));
                }
            }

            const totalBalance = [...uniqueBalances.values()].reduce(
                (sum, bal) => sum + bal,
                0,
            );
            const totalMidBalance = [...uniqueMidBalances.values()].reduce(
                (sum, bal) => sum + bal,
                0,
            );

            return {
                rows: result,
                count: result.length,
                totalBalance: totalBalance,
                totalMidBalance: totalMidBalance,
                actions: {},
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
