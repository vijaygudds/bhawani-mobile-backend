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
export class LACClosingBalanceOfAccountReport extends BaseHook {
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
            const account_type = previousData.fetchOptions['account_type'];
            const ActiveStatus = previousData.fetchOptions['ActiveStatus'];
            const MaturedStatus = previousData.fetchOptions['MaturedStatus'];
            const branch_id = previousData.fetchOptions['branch_id'];

            const conditions = this.buildConditions(
                branch_id,
                account_type,
                ActiveStatus,
                MaturedStatus,
            );
            const accountConditions =
                conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';

            const [data, accountCount, totalClosingBalance] = await Promise.all(
                [
                    this.fetchMainData(asOnDate, accountConditions),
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
        accountType: string,
        ActiveStatus: string,
        MaturedStatus: string,
    ): string[] {
        const conditions = [];
        if (branch_id) {
            conditions.push(`a.branch_id = ${branch_id}`);
        }
        if (ActiveStatus !== 'All')
            conditions.push(`a.ActiveStatus = ${ActiveStatus}`);
        if (MaturedStatus !== 'All')
            conditions.push(`a.MaturedStatus = ${MaturedStatus}`);
        if (accountType !== 'Loan' && accountType) {
            conditions.push(`a.account_type = '${accountType}'`);
        } else if (accountType === 'Loan') {
            conditions.push(`a.scheme_type = '${accountType}'`);
        }
        return conditions;
    }

    private async fetchMainData(
        asOnDate: string,
        accountConditions: string,
    ): Promise<any[]> {
        const sql = `
            SELECT
                a.id,
                a.AccountNumber AS related_account,
                a.created_at AS account_created_at,
                m.name AS member_name,
                m.FatherName AS father_name,
                m.PermanentAddress AS permanent_address,
                m.PhoneNos AS phone_no,
                a.scheme_name,
                CASE
                    WHEN a.MaturedStatus = 1 THEN 'Matured'
                    ELSE 'UnMatured'
                END AS maturity_status,
                CASE
                    WHEN a.ActiveStatus = 1 THEN 'Active'
                    ELSE 'InActive'
                END AS Active_Status,
                COALESCE(
                    COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                    COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0),
                    0
                ) AS closing_balance_of_account,
                CASE 
                    WHEN a.LockingStatus = 1 THEN a.lock_status_changed_reason
                    ELSE NULL
                END AS lock_status_changed_reason,
               -- m.id AS member_id,
               -- CASE WHEN a.account_type = 'SM' THEN msb.AccountNumber ELSE NULL END AS saving_account,
               -- CASE WHEN a.account_type = 'SM' THEN msbb.name ELSE NULL END AS saving_branch
                CASE WHEN a.account_type = 'SM' THEN msb.saving_accounts ELSE NULL END AS saving_account,
                CASE WHEN a.account_type = 'SM' THEN msb.saving_inactiveType ELSE NULL END AS saving_inactiveType,
                CASE WHEN a.account_type = 'SM' THEN msb.saving_branches ELSE NULL END AS saving_branch
            FROM
                accounts AS a
            JOIN
                members AS m ON m.id = a.member_id
            -- LEFT JOIN
            --     (
            --         SELECT sub.*
            --         FROM (
            --             SELECT 
            --                 acc.*,
            --                 ROW_NUMBER() OVER (
            --                     PARTITION BY acc.member_id 
            --                     ORDER BY acc.created_at DESC   -- ya jo bhi tiebreaker sahi ho
            --                 ) AS rn
            --             FROM accounts acc
            --             WHERE acc.account_type = 'Saving' 
            --             AND acc.ActiveStatus = 1
            --             AND acc.DefaultAC = false            -- default/template accounts exclude karo
            --         ) sub
            --         WHERE sub.rn = 1
            -- ) AS msb ON msb.member_id = m.id
            
            -- LEFT JOIN
            --    branches AS msbb on msbb.id = msb.branch_id    
            LEFT JOIN
            (
                SELECT 
                    acc.member_id,
                    GROUP_CONCAT(acc.AccountNumber ORDER BY acc.created_at DESC SEPARATOR ', ') AS saving_accounts,
                    GROUP_CONCAT(acc.locking_type ORDER BY acc.created_at DESC SEPARATOR ', ') AS saving_inactiveType,
                    GROUP_CONCAT(DISTINCT b.name ORDER BY b.name SEPARATOR ', ') AS saving_branches
                FROM accounts acc
                LEFT JOIN branches b ON b.id = acc.branch_id
                WHERE acc.account_type = 'Saving'
                AND acc.scheme_json->>'$.is_security' = 0
                AND acc.DefaultAC = false
                GROUP BY acc.member_id
            ) AS msb ON msb.member_id = m.id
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
                    GROUP BY
                        tr.account_id
                ) AS ts ON ts.account_id = a.id
            WHERE
                a.created_at <= :asOnDate
                AND a.DefaultAC = false
                ${accountConditions}
            HAVING
                closing_balance_of_account <> 0    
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
                SUM(COALESCE(
                    COALESCE(a.OpeningBalanceCr + COALESCE(ts.total_credit, 0), 0) -
                    COALESCE(a.OpeningBalanceDr + COALESCE(ts.total_debit, 0), 0),
                    0
                )) AS total_closing_balance_of_account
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
