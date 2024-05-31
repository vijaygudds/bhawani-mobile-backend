import { Scopes, Table } from 'sequelize-typescript';
import { Op, literal } from 'sequelize';
import Account from './Account';
import Agent from './Agent';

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
}))
@Table
export class AgentReport extends Agent {}
