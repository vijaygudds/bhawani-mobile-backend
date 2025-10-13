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
            const account_type = previousData.fetchOptions['account_type'];
            const myDate = previousData.user.workingDate;
            const endDate = myDate.toString(false);

            const monthRanges: { name: string; start: string; end: string }[] =
                [];

            // Generate month ranges in descending order (latest first)
            for (let i = 0; i < 6; i++) {
                const currentMonthDate = myDate.addMonths(-i);
                const monthStart = currentMonthDate
                    .firstDateOfMonth()
                    .toString(false);
                const monthEnd = currentMonthDate
                    .lastDateOfMonth()
                    .toString(false);
                monthRanges.push({
                    // Push instead of unshift to get descending order
                    name: currentMonthDate.toString(false).substring(0, 7),
                    start: monthStart,
                    end: monthEnd,
                });
            }

            // Combine "Before" and "June" into a single category
            const juneMonthDate = myDate.addMonths(-5); // This is the June in your example if myDate is Oct
            const juneStart = juneMonthDate.firstDateOfMonth().toString(false);
            const juneEnd = juneMonthDate.lastDateOfMonth().toString(false);
            const beforeJuneName = `Before ${juneMonthDate
                .toString(false)
                .substring(0, 7)}`;

            // Remove the old "Before" entry if it exists from your original logic
            // We're handling the "before" logic here by combining it with the earliest month

            // Adjust the `monthRanges` array to combine "Before" and the earliest month (June)
            // The last item in `monthRanges` is now the oldest month (e.g., June if myDate is Oct)
            const oldestMonth = monthRanges.pop(); // This will be the "June" range
            monthRanges.push({
                name: `${beforeJuneName}`, // Combined name
                start: '2009-01-01 00:00:00', // Start from ancient times
                end: oldestMonth.end, // End at the end of the oldest month
            });

            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });

            let filedType: string[] = []; // Explicitly type as string array

            if (account_type === 'All') {
                filedType = loanAccountTypes.flatMap((config) => {
                    // *** ADDED CHECK HERE ***
                    if (
                        config.config_value &&
                        Array.isArray(config.config_value)
                    ) {
                        return config.config_value.map(
                            (item: { value: string }) => item.value,
                        );
                    } else {
                        // Log a warning if a config_value is not an array or is undefined/null
                        console.warn(
                            'BhawaniConfig config_value is not an array or is undefined/null for ACCOUNT_TYPE:',
                            config.config_value,
                        );
                        return [];
                    }
                });
            } else if (typeof account_type === 'string') {
                filedType = [account_type];
            }

            const conditions = [];
            // Ensure filedType is not empty before joining, to prevent `IN ()` in SQL
            const filedTypeList =
                filedType.length > 0
                    ? filedType.map((type) => `'${type}'`).join(',')
                    : null; // Use null or handle gracefully if no types are found

            if (filedTypeList) {
                // Only add condition if there are actual types
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }

            // General conditions for active and non-legal accounts
            conditions.push(
                '(a.bike_surrendered = false OR ( a.bike_surrendered = true AND a.is_bike_returned = true ) OR ( a.bike_surrendered = true AND a.is_bike_auctioned = true ))',
            );
            conditions.push(
                `(a.is_in_legal = false AND a.is_given_for_legal_process = false AND (a.is_in_arbitration = false OR a.is_in_arbitration IS NULL))`,
            );
            conditions.push(`a.DefaultAC = false AND a.ActiveStatus = true`);

            // If no conditions exist, this will lead to an invalid SQL query.
            // Consider what to do if `filedType` is empty and no other conditions are present.
            // For now, assuming there will always be other conditions.
            if (conditions.length === 0) {
                // Handle case where no conditions are formed, perhaps throw an error
                throw new Error('No valid conditions for account filtering.');
            }

            const AllTransactionTypesReceivedAmount =
                '18, 52, 66, 65, 68, 69, 70, 71, 75, 77, 78, 80, 81, 82, 83, 84,  86, 87';

            const baseSql = `
                WITH AccountClassification AS (
                    SELECT
                        a.id AS account_id,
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
                        a.id
                )
                SELECT
                    ac.account_in AS Type,
                    ${monthRanges
                        .map((range, index) => {
                            // Ensure the column name is valid by replacing special characters
                            const monthAlias = range.name.replace(
                                /[^a-zA-Z0-9]/g,
                                '_',
                            );
                            return `COUNT(CASE WHEN ac.last_received_transaction_date >= '${range.start}' AND ac.last_received_transaction_date <= '${range.end}' THEN ac.account_id END) AS \`${range.name}\``;
                        })
                        .join(',\n')}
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
