import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class LACLegalCaseDetailsReport extends BaseHook {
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
            const f = previousData.fetchOptions;
            const dealer_id = f['dealer_id'];
            const court_name = f['court_name'];
            const account_id = f['account_id'];
            const from_date = f['from_date'];
            const to_date = f['to_date'] + ' 23:59:59';
            const legal_status = f['legal_status'];
            const account_type = f['account_type'];
            const is_bike_auctioned = f['is_bike_auctioned'];
            const is_legal_case_finalised = f['is_legal_case_finalised'];
            const ActiveStatus = f['ActiveStatus'];

            // account types
            let filedType: string[] = [];
            if (account_type === 'All') {
                const loanAccountTypes = await this.configModel.findAll({
                    attributes: ['config_value'],
                    where: { config_key: 'ACCOUNT_TYPE' },
                });
                filedType = loanAccountTypes.flatMap((config) =>
                    Array.isArray(config.config_value)
                        ? config.config_value.map(
                              (item: { value: string }) => item.value,
                          )
                        : [],
                );
            } else if (typeof account_type === 'string') {
                filedType = [account_type];
            }

            // conditions
            const conditions: string[] = [];
            if (dealer_id) conditions.push(`a.dealer_id = :dealer_id`);
            if (ActiveStatus !== 'All')
                conditions.push(`a.ActiveStatus = :ActiveStatus`);
            if (is_legal_case_finalised !== 'All')
                conditions.push(
                    `a.is_legal_case_finalised = :is_legal_case_finalised`,
                );
            if (is_bike_auctioned !== 'All')
                conditions.push(`a.is_bike_auctioned = :is_bike_auctioned`);
            if (account_id) conditions.push(`a.id = :account_id`);
            if (filedType.length > 0)
                conditions.push(`a.account_type IN (:filedType)`);
            if (court_name) conditions.push(`lc.court LIKE :court_name`);

            if (legal_status === 'All') {
                conditions.push(`(
                    a.is_in_legal = true
                    OR a.is_in_arbitration = true
                    OR a.is_given_for_legal_process = true
                )`);
            } else {
                switch (legal_status) {
                    case 'is_in_legal':
                        conditions.push(`a.is_in_legal = true`);
                        break;
                    case 'is_in_arbitration':
                        conditions.push(
                            `(a.is_in_arbitration = TRUE OR a.is_in_arbitration IS NULL)`,
                        );
                        break;
                    case 'is_in_legal_process':
                        conditions.push(`a.is_given_for_legal_process = true`);
                        break;
                }
            }

            const sql = `
    WITH latest_legal_case AS (
        SELECT lc.*
        FROM account_legal_case lc
        INNER JOIN (
            SELECT account_id, MAX(id) AS max_id
            FROM account_legal_case
            GROUP BY account_id
        ) latest ON lc.account_id = latest.account_id AND lc.id = latest.max_id
    ),
    memorandum_stats AS (
        SELECT
            mtr.account_id,
            COALESCE(SUM(mtr.amountDr), 0) AS gst_amount_dr,
            COALESCE(SUM(mtr.amountCr), 0) AS gst_amount_cr
        FROM memorandum_transactionsrow mtr
        GROUP BY mtr.account_id
    )
    SELECT
        a.dealer_id,
        COALESCE(d.name, 'No Dealer') AS dealer_name,
        COUNT(*) AS total_accounts,
        COALESCE(SUM(a.Amount), 0) AS total_loan_amount,
        COALESCE(SUM(a.CurrentBalanceCr), 0) AS total_credit,
        COALESCE(SUM(a.CurrentBalanceDr - a.CurrentBalanceCr), 0) AS total_current_balance,
        COALESCE(SUM(ms.gst_amount_dr - ms.gst_amount_cr), 0) AS total_gst_balance,
        COALESCE(SUM(lc.amount), 0) AS legal_case_amount
    FROM accounts AS a
    JOIN members AS m ON a.member_id = m.id
    LEFT JOIN dealers AS d ON a.dealer_id = d.id
    LEFT JOIN latest_legal_case AS lc ON lc.account_id = a.id
    LEFT JOIN memorandum_stats AS ms ON ms.account_id = a.id
    WHERE
        a.DefaultAC = false
        AND a.scheme_type = 'Loan'
        AND a.created_at BETWEEN :from_date AND :to_date
        ${conditions.length ? 'AND ' + conditions.join(' AND ') : ''}
    GROUP BY a.dealer_id, d.name
    ORDER BY total_current_balance DESC
`;

            const rows: any[] = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
                transaction,
                replacements: {
                    dealer_id,
                    from_date,
                    to_date,
                    ActiveStatus,
                    filedType,
                    account_id,
                    is_bike_auctioned,
                    is_legal_case_finalised,
                    court_name: `%${court_name}%`,
                },
            });

            const totals = rows.reduce(
                (t, r) => ({
                    total_accounts: t.total_accounts + Number(r.total_accounts),
                    total_loan_amount:
                        t.total_loan_amount + Number(r.total_loan_amount),
                    total_credit: t.total_credit + Number(r.total_credit),
                    total_current_balance:
                        t.total_current_balance +
                        Number(r.total_current_balance),
                    total_gst_balance:
                        t.total_gst_balance + Number(r.total_gst_balance),
                    legal_case_amount:
                        t.legal_case_amount + Number(r.legal_case_amount),
                }),
                {
                    total_accounts: 0,
                    total_loan_amount: 0,
                    total_credit: 0,
                    total_current_balance: 0,
                    total_gst_balance: 0,
                    legal_case_amount: 0,
                },
            );

            return { count: rows.length, rows, totals };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
