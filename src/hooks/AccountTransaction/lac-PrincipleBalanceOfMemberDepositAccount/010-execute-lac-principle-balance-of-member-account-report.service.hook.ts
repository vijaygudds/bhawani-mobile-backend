import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACPrincipleBalanceOfMemberAccountReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const asOnDate =
                new MyDate(previousData.fetchOptions['till_date']).toString() +
                ' 23:59:59';
            // const { account_type, ActiveStatus, MaturedStatus } =
            //     previousData.fetchOptions;
            const account_type = previousData.fetchOptions['account_type'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
            const MaturedStatus = previousData.fetchOptions['MaturedStatus'];
            const branch_id = previousData.fetchOptions['branch_id'];
            const member_id = previousData.fetchOptions['member_id'];

            const conditions = this.buildConditions(
                branch_id,
                member_id,
                account_type,
                ActiveStatus,
                MaturedStatus,
            );
            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            const [data, accountCount, totalClosingBalance] = await Promise.all(
                [
                    // this.fetchMainData(asOnDate, accountConditions),
                    this.fetchMainData(
                        asOnDate,
                        accountConditions,
                        account_type,
                    ),

                    this.fetchAccountCount(asOnDate, accountConditions),
                    this.fetchTotalClosingBalance(asOnDate, accountConditions),
                ],
            );

            return {
                count: (accountCount[0] as any).total_accounts,
                rows: data,
                totalClosingBalance:
                    (totalClosingBalance[0] as any)
                        .total_closing_balance_of_account || 0,
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }

    private buildConditions(
        branch_id: number,
        member_id: number,
        accountType: string,
        ActiveStatus: string,
        MaturedStatus: string,
    ): string[] {
        const conditions = [];
        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }
        if (member_id) {
            conditions.push(`a.member_id = ${member_id}`);
        }
        if (ActiveStatus !== 'All')
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
        if (MaturedStatus !== 'All')
            conditions.push(`a.MaturedStatus = ${MaturedStatus}`);
        if (accountType !== 'Loan' && accountType) {
            conditions.push(`a.account_type = '${accountType}'`);
        }
        // else if (accountType === 'Loan') {
        //     conditions.push(`a.scheme_type = '${accountType}'`);
        // }
        return conditions;
    }

    private async fetchMainData(
        asOnDate: string,
        accountConditions: string,
        accountType?: string,
    ): Promise<any[]> {
        const sql = `
            SELECT
                a.member_id,
                COUNT(
                    DISTINCT
                    CASE 
                        WHEN 
                            (COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                            COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0)) > 0
                        THEN a.id
                        ELSE NULL 
                    END
                ) AS account_count,
                GROUP_CONCAT(
                    CASE 
                        WHEN 
                            (COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                            COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0)) > 0
                        THEN a.AccountNumber 
                        ELSE NULL 
                    END
                    SEPARATOR ', '
                ) AS related_accounts,
                Max(a.created_at) AS account_created_at,
                m.name AS member_name,
                m.FatherName AS father_name,
                m.PermanentAddress AS permanent_address,
                m.PhoneNos AS phone_no,
                a.scheme_name,
                -- a.OpeningBalanceCr,
                -- ts.total_credit,
                -- a.OpeningBalanceDr,
                -- ts.total_debit,
                -- Individual account balances in sum format
                -- GROUP_CONCAT(
                --     CASE 
                --         WHEN 
                --             (COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                --             COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0)) <> 0
                --         THEN COALESCE(
                --             COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                --             COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0),
                --             0
                --         )
                --         ELSE NULL 
                --     END
                --     SEPARATOR ' + '
                -- ) AS account_balance_calculation,
                -- Member के सभी accounts की total closing balance
                SUM(
                    CASE 
                        WHEN (
                            COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                            COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0)
                        ) > 0 
                        THEN 
                            COALESCE(
                                COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                                COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0),
                                0
                            )
                        ELSE 0
                    END
                ) AS principle_amount_asOnDate,
                -- Principle amount: sum of amountCr where transaction_type_id in (20,4,10,9)
                -- ts.total_credit,
                -- a.OpeningBalanceCr,
                -- a.OpeningBalanceDr,
                -- ts.total_debit,
                -- -- SUM(
                -- --     COALESCE(
                -- --         COALESCE(a.OpeningBalanceCr + COALESCE(principle_data.total_principleCr, 0), 0) -
                -- --         COALESCE(a.OpeningBalanceDr + COALESCE(principle_data.total_principleDr, 0), 0),
                -- --         0
                -- --     )
                -- -- ) AS principle_amount,
                 
                CASE 
                    WHEN a.LockingStatus = 1 THEN a.lock_status_changed_reason
                    ELSE NULL
                    END AS lock_status_changed_reason
            FROM
                accounts AS a
            LEFT JOIN
                members AS m ON m.id = a.member_id
            LEFT JOIN
                (
                    SELECT
                        tr.account_id,
                        SUM(tr.amountCr) AS total_credit,
                        SUM(tr.amountDr) AS total_debit
                    FROM
                        transaction_row AS tr
                    WHERE
                        tr.created_at < :asOnDate
                        AND tr.transaction_type_id IN (20,4,10,9,26,24,25,5,13)
                       -- AND tr.transaction_type_id NOT IN (33,16,30,17,14,48)
                    GROUP BY
                        tr.account_id
                ) AS ts ON ts.account_id = a.id
            WHERE
                a.created_at <= :asOnDate
                AND a.DefaultAC = false
                ${accountConditions}
            GROUP BY 
                a.member_id
            HAVING
                principle_amount_asOnDate <> 0
        `;

        return this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
            replacements: { asOnDate },
        });
    }

    private async fetchAccountCount(
        asOnDate: string,
        accountConditions: string,
    ): Promise<any[]> {
        const sql = `
            SELECT COUNT(*) AS total_accounts 
            FROM accounts a 
            WHERE 1=1 ${accountConditions} AND a.created_at <= :asOnDate
        `;

        return this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
            replacements: { asOnDate },
        });
    }

    private async fetchTotalClosingBalance(
        asOnDate: string,
        accountConditions: string,
    ): Promise<any[]> {
        const sql = `
            SELECT
                SUM(
                    CASE 
                        WHEN (
                            COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                            COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0)
                        ) > 0 
                        THEN 
                            COALESCE(
                                COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                                COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0),
                                0
                            )
                        ELSE 0
                    END
                ) AS total_closing_balance_of_account
            FROM 
                accounts AS a
            LEFT JOIN 
                (
                    SELECT
                        tr.account_id,
                        SUM(tr.amountCr) AS total_credit,
                        SUM(tr.amountDr) AS total_debit
                    FROM
                        transaction_row AS tr
                    WHERE
                        tr.created_at < :asOnDate
                        AND tr.transaction_type_id IN (20,4,10,9,26,24,25,5,13)  

                    GROUP BY
                        tr.account_id
                ) AS ts ON ts.account_id = a.id
            WHERE
                a.created_at <= :asOnDate
                ${accountConditions}
        `;

        return this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
            replacements: { asOnDate },
        });
    }
}
