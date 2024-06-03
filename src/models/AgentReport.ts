import { Scopes, Table } from 'sequelize-typescript';
import { Op, literal } from 'sequelize';
import Agent from './Agent';
import {
    TRA_DDS_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_RECURRING_ACCOUNT_AMOUNT_DEPOSIT,
} from 'src/dto/constants';

@Scopes(() => ({
    crpbInRange: (
        startDate: string,
        endDate: string,
        branch_id?: number,
        agent_id?: number,
    ) => {
        const levelExpressions = [];
        const businessExpressions = [];

        for (let level = 0; level <= 10; level++) {
            const levelExpression = `
                (
                    SELECT SUM(accounts.scheme_json->>'$.CRPB' * accounts.Amount / 100)
                    FROM accounts
                    ${
                        level > 0
                            ? `INNER JOIN agents AS level${level}Agent ON accounts.agent_id = level${level}Agent.id`
                            : ''
                    }
                    ${Array.from({ length: level }, (_, i) => {
                        const joinAlias = `parent${i + 1}Agent`;
                        const joinCondition =
                            i === 0
                                ? `level${level}Agent.sponsor_id = ${joinAlias}.id`
                                : `parent${i}Agent.sponsor_id = ${joinAlias}.id`;
                        return `INNER JOIN agents AS ${joinAlias} ON ${joinCondition}`;
                    }).join(' ')}
                    WHERE ${
                        level > 0
                            ? `level${level}Agent.sponsor_id`
                            : 'accounts.agent_id'
                    } = AgentReport.id
                    AND accounts.created_at BETWEEN '${startDate}' AND '${endDate}'
                )
            `;
            const businessExpression = `
                (
                    SELECT SUM(accounts.Amount)
                    FROM accounts
                    ${
                        level > 0
                            ? `INNER JOIN agents AS level${level}Agent ON accounts.agent_id = level${level}Agent.id`
                            : ''
                    }
                    ${Array.from({ length: level }, (_, i) => {
                        const joinAlias = `parent${i + 1}Agent`;
                        const joinCondition =
                            i === 0
                                ? `level${level}Agent.sponsor_id = ${joinAlias}.id`
                                : `parent${i}Agent.sponsor_id = ${joinAlias}.id`;
                        return `INNER JOIN agents AS ${joinAlias} ON ${joinCondition}`;
                    }).join(' ')}
                    WHERE ${
                        level > 0
                            ? `level${level}Agent.sponsor_id`
                            : 'accounts.agent_id'
                    } = AgentReport.id
                    AND accounts.created_at BETWEEN '${startDate}' AND '${endDate}'
                    AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                )
            `;
            // if (level === 0) {
            //     firstLevelCRPB = levelExpression;
            //     firstLevelBusiness = businessExpression;
            // } else {
            levelExpressions.push([
                literal(levelExpression),
                `level_${level}_crpb`,
            ]);
            businessExpressions.push([
                literal(businessExpression),
                `level_${level}_business`,
            ]);
            // }
        }

        const levelSumExpression = levelExpressions
            .slice(1)
            .map((expr) => `COALESCE(${expr[0].val}, 0)`)
            .join(' + ');

        const businessSumExpression = businessExpressions
            .slice(1)
            .map((expr) => `COALESCE(${expr[0].val}, 0)`)
            .join(' + ');

        const otherFieldsExpression = [
            [
                literal(
                    '(SELECT name FROM members WHERE members.id = AgentReport.member_id)',
                ),
                'member_name',
            ],
            [
                literal(`
                    (
                        SELECT SUM(accounts.amount)
                        FROM accounts
                        WHERE ${
                            agent_id
                                ? `accounts.agent_id = ${agent_id}`
                                : `accounts.agent_id = AgentReport.id`
                        }
                        AND accounts.created_at BETWEEN '${startDate}' AND '${endDate}'
                        AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                    )
                `),
                'selfBusiness',
            ],
            // [literal(`(${firstLevelCRPB})`), 'level_0_crpb'],
            // [literal(`(${firstLevelBusiness})`), 'level_0_business'],
            [literal(`(${levelSumExpression})`), 'total_crpb'],
            [literal(`(${businessSumExpression})`), 'total_business'],
        ];

        return {
            attributes: {
                include: [
                    ...levelExpressions,
                    ...businessExpressions,
                    ...otherFieldsExpression,
                ],
            },
            where: {
                ...(agent_id
                    ? { id: agent_id }
                    : { id: { [Op.col]: 'AgentReport.id' } }),
                // ...(branch_id && { '$Account.branch_id$': branch_id }),
            },
            group: ['AgentReport.id'],
        };
    },
    comparativeData: (
        from_date: string,
        to_date: string,
        report_type: string,
        account_type?: string,
        ActiveStatus?: string,
        branch_id?: number,
        agent_id?: number,
    ) => {
        if (report_type === 'collection') {
            const account_types = {
                RD: 10,
                DDS: 20,
            };

            const fields = [];
            const remove_zero_condition = [];

            for (const [key, tr_type] of Object.entries(account_types)) {
                const amountCompared = literal(`
                    (
                        SELECT SUM(amountCr)
                        FROM transaction_row tr
                        INNER JOIN transactions at ON at.id = tr.transaction_id
                        INNER JOIN accounts a ON a.id = at.reference_id
                        WHERE tr.transaction_type_id = '${tr_type}'
                        AND a.agent_id = ${
                            agent_id ? agent_id : 'AgentReport.id'
                        }
                        ${
                            ActiveStatus
                                ? `AND a.ActiveStatus = '${ActiveStatus}'`
                                : ''
                        }
                        ${
                            account_type
                                ? `AND a.account_type = '${account_type}'`
                                : ''
                        }
                            AND tr.created_at BETWEEN '${from_date}' AND '${to_date}'
                        )
                        `);
                // ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}

                // ${branch_id ? `AND a.branch_id = ${branch_id}` : ''}
                const accountsCount = literal(`
                    (
                        SELECT COUNT(DISTINCT a.id)
                        FROM transaction_row atr
                        INNER JOIN transactions at ON at.id = atr.transaction_id
                        INNER JOIN accounts a ON a.id = at.reference_id
                        WHERE atr.transaction_type_id = '${tr_type}'
                        AND a.agent_id = ${
                            agent_id ? agent_id : 'AgentReport.id'
                        }
                        ${
                            ActiveStatus
                                ? `AND a.ActiveStatus = '${ActiveStatus}'`
                                : ''
                        }
                        ${
                            account_type
                                ? `AND a.account_type = '${account_type}'`
                                : ''
                        }
                        AND atr.created_at BETWEEN '${from_date}' AND '${to_date}'
                    )
                `);

                fields.push([amountCompared, `${key}_amount_compared`]);
                fields.push([accountsCount, `${key}_accounts_count`]);
                remove_zero_condition.push(literal(`(${accountsCount}) > 0`));
            }

            return {
                attributes: {
                    include: fields,
                },
                // where: {
                //     ...remove_zero_condition,
                // },
                where: {
                    ...(agent_id
                        ? { id: agent_id }
                        : { id: { [Op.col]: 'AgentReport.id' } }),
                    // ...(branch_id && { '$Account.branch_id$': branch_id }),
                },
                order: [[literal('RD_amount_compared'), 'DESC']],
                group: ['AgentReport.id'],
            };
        }

        // return {};
    },
}))
@Table
export class AgentReport extends Agent {}
