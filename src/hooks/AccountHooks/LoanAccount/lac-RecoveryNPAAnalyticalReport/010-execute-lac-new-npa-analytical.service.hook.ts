import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Op, QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACLoanNewNpaAnalyticalReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        try {
            // Set session variable for GROUP_CONCAT max length
            await this.sequelize.query(
                'SET SESSION group_concat_max_len = 1000000',
                { transaction },
            );

            const account_type = previousData.fetchOptions['account_type'];
            const myDate = previousData.user.workingDate;

            // ✅ Check if endDate is greater than current date
            const today = new MyDate(new Date());
            const todayDateString = today.toString(true);

            let endDate = myDate.toString(false);

            if (endDate > todayDateString + ' 23:59:59') {
                endDate = todayDateString + ' 23:59:59';
                console.log(`EndDate was in future. Adjusted to ${endDate}`);
            } else if (endDate && !endDate.includes('23:59:59')) {
                const dateOnly = endDate.split(' ')[0];
                endDate = dateOnly + ' 23:59:59';
            }

            const monthRanges: { name: string; start: string; end: string }[] =
                [];

            const getMonthAbbreviation = (date: MyDate): string => {
                const monthNames = [
                    'JAN',
                    'FEB',
                    'MAR',
                    'APR',
                    'MAY',
                    'JUN',
                    'JUL',
                    'AUG',
                    'SEP',
                    'OCT',
                    'NOV',
                    'DEC',
                ];
                return monthNames[date.getMonth()];
            };

            // Generate month ranges in descending order (latest first)
            for (let i = 0; i < 6; i++) {
                const currentMonthDate = myDate.addMonths(-i);
                const monthStart = currentMonthDate
                    .firstDateOfMonth()
                    .toString(false);
                const monthEnd = currentMonthDate
                    .lastDateOfMonth()
                    .toString(false)
                    .replace('00:00:00', '23:59:59');
                monthRanges.push({
                    name: getMonthAbbreviation(currentMonthDate),
                    start: monthStart,
                    end: monthEnd,
                });
            }

            // Combine "Before" and earliest month into single category
            const juneMonthDate = myDate.addMonths(-5);
            const beforeJuneName = `${getMonthAbbreviation(
                juneMonthDate,
            )} + Before`;

            const oldestMonth = monthRanges.pop();
            monthRanges.push({
                name: beforeJuneName,
                start: '2009-01-01 00:00:00',
                end: oldestMonth.end,
            });

            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

            let filedType: string[] = [];

            if (account_type === 'All') {
                filedType = loanAccountTypes.flatMap((config) => {
                    if (
                        config.config_value &&
                        Array.isArray(config.config_value)
                    ) {
                        return config.config_value.map(
                            (item: { value: string }) => item.value,
                        );
                    } else {
                        console.warn(
                            'BhawaniConfig config_value is not an array for ACCOUNT_TYPE:',
                            config.config_value,
                        );
                        return [];
                    }
                });
            } else if (typeof account_type === 'string') {
                filedType = [account_type];
            }

            const conditions = [];
            const filedTypeList =
                filedType.length > 0
                    ? filedType.map((type) => `'${type}'`).join(',')
                    : null;

            if (filedTypeList) {
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            conditions.push(
                '(a.bike_surrendered = false OR ( a.bike_surrendered = true AND a.is_bike_returned = true ) OR ( a.bike_surrendered = true AND a.is_bike_auctioned = true ))',
            );
            conditions.push(
                `(a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))`,
            );
            conditions.push(`a.DefaultAC = false AND a.ActiveStatus = true`);

            if (conditions.length === 0) {
                throw new Error('No valid conditions for account filtering.');
            }

            const AllTransactionTypesReceivedAmount =
                '18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84, 86, 87';

            // Generate SELECT clause with COUNT and GROUP_CONCAT for each month
            const monthSelectClauses = monthRanges
                .map((range) => {
                    return `COUNT(CASE WHEN ac.last_received_transaction_date >= '${range.start}' AND ac.last_received_transaction_date <= '${range.end}' THEN ac.account_id END) AS \`${range.name}_Count\`,
            GROUP_CONCAT(CASE WHEN ac.last_received_transaction_date >= '${range.start}' AND ac.last_received_transaction_date <= '${range.end}' THEN ac.AccountNumber END SEPARATOR ',') AS \`${range.name}_Accounts\``;
                })
                .join(',\n');

            const baseSql = `
            WITH AccountClassification AS (
                SELECT
                    a.id AS account_id,
                    a.AccountNumber,
                    MAX(CASE
                        WHEN (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) = 0
                            AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :endDate THEN 'NO_DUES'
                        WHEN (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NOT NULL AND DueDate < :endDate) = 0
                            AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) > 0
                            AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :endDate THEN 'NON_STARTER'
                        WHEN (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) > 0
                            AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) <= 2
                            AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :endDate THEN 'DUE_LIST'
                        WHEN (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) > 2
                            AND (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) <= 4
                            AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :endDate THEN 'HARD_LIST'
                        WHEN (SELECT COUNT(*) FROM premiums WHERE account_id = a.id AND PaidOn IS NULL AND DueDate < :endDate) >= 5
                            AND (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) >= :endDate THEN 'NPA'
                        WHEN (SELECT MAX(DueDate) FROM premiums WHERE account_id = a.id) < :endDate THEN 'TIME_COLLAPSE'
                        ELSE 'UNDEFINED'
                    END) AS account_in,
                    MAX(tr.created_at) AS last_received_transaction_date
                FROM
                    accounts AS a
                LEFT JOIN
                    transaction_row tr ON a.id = tr.account_id AND tr.transaction_type_id IN (${AllTransactionTypesReceivedAmount})
                WHERE
                    ${conditions.join(' AND ')}
                GROUP BY
                    a.id, a.AccountNumber
            )
            SELECT
                ac.account_in AS Type,
                ${monthSelectClauses}
            FROM
                AccountClassification ac
            GROUP BY
                ac.account_in
            ORDER BY
                ac.account_in
        `;

            const data = await this.sequelize.query(baseSql, {
                type: QueryTypes.SELECT,
                replacements: { endDate: endDate },
                transaction,
            });
            return {
                count: data.length,
                rows: data,
            };
        } catch (error) {
            console.error(
                'Error executing monthly summary report:',
                error.message,
            );
            throw error;
        }
    }
}
