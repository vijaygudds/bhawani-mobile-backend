import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACLoanAccountVisitROLast3MonthsReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const from_date = new MyDate(previousData.fetchOptions['from_date'])
            .firstDateOfMonth()
            .toString();
        const to_date = `${new MyDate(previousData.fetchOptions['to_date'])
            .lastDateOfMonth()
            .toString()} 23:59:59`;

        // First, get the list of months between from_date and to_date
        const monthsQuery = `
            WITH RECURSIVE date_range AS (
                SELECT 
                    DATE_FORMAT('${from_date}', '%Y-%m-01') as date
                UNION ALL
                SELECT 
                    DATE_ADD(date, INTERVAL 1 MONTH)
                FROM date_range
                WHERE DATE_ADD(date, INTERVAL 1 MONTH) <= DATE_FORMAT('${to_date}', '%Y-%m-01')
            )
            SELECT 
                GROUP_CONCAT(
                    CONCAT(
                        'MAX(CASE WHEN DATE_FORMAT(mma.from_date, \\'%Y-%m\\') = \\'',
                        DATE_FORMAT(date, '%Y-%m'),
                        '\\' THEN ro.name END) as \`',
                        DATE_FORMAT(date, '%b_%y'),
                        '\`'
                    )
                    ORDER BY date
                ) as columns
            FROM date_range`;

        const [monthsResult] = (await this.sequelize.query(monthsQuery, {
            type: QueryTypes.SELECT,
        })) as any[];

        const dynamicColumns = monthsResult.columns;

        const mainQuery = `
            WITH MonthlyMoAsso AS (
                SELECT 
                    account_id,
                    mo_id,
                    from_date,
                    _to_date,
                    DATE_FORMAT(from_date, '%b_%y') as month_year,
                    ROW_NUMBER() OVER (
                        PARTITION BY 
                            account_id, 
                            DATE_FORMAT(from_date, '%Y%m')
                        ORDER BY 
                            from_date DESC
                    ) as rn
                FROM mo_account_association
                WHERE from_date >= '${from_date}'
                AND _to_date <= '${to_date}'
            ),
            AccountMonthCount AS (
                SELECT 
                    account_id,
                    COUNT(DISTINCT DATE_FORMAT(from_date, '%Y%m')) as month_count
                FROM mo_account_association
                WHERE from_date >= '${from_date}'
                AND _to_date <= '${to_date}'
                GROUP BY account_id
                HAVING month_count >= 3
            )
            SELECT DISTINCT
                a.AccountNumber,
                m.name AS member_name,
                m.PhoneNos AS phone_no,
                m.PanNo AS pan_no,
                m.FatherName,
                m.CurrentAddress,
                m.landmark,
                (
                    SELECT COUNT(*) 
                    FROM premiums p 
                    WHERE p.account_id = a.id 
                    AND p.DueDate < '${to_date}' 
                    AND (p.PaidOn IS NULL OR p.PaidOn >= '${to_date}')
                ) AS due_premium_count,
                JSON_UNQUOTE(JSON_EXTRACT(a.scheme_json, '$.name')) AS Scheme,
                (
                    SELECT p.PaidOn 
                    FROM premiums p 
                    WHERE p.account_id = a.id 
                    AND p.PaidOn IS NOT NULL 
                    ORDER BY p.id DESC 
                    LIMIT 1
                ) AS last_paid_on,
                ${dynamicColumns}
            FROM
                accounts a
            JOIN members m ON a.member_id = m.id
            JOIN AccountMonthCount amc ON amc.account_id = a.id
            JOIN MonthlyMoAsso mma ON mma.account_id = a.id AND mma.rn = 1
            JOIN mos ro ON mma.mo_id = ro.id
            WHERE
                a.scheme_type = 'Loan'
                AND a.ActiveStatus = TRUE
                AND NOT EXISTS (
                    SELECT 1 
                    FROM transaction_row tr 
                    WHERE tr.account_id = a.id 
                    AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                )
            GROUP BY 
                a.id,
                a.AccountNumber,
                m.name,
                m.PhoneNos,
                m.PanNo,
                m.FatherName,
                m.CurrentAddress,
                m.landmark,
                a.scheme_json`;

        const data = await this.sequelize.query(mainQuery, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
        };
    }
}
