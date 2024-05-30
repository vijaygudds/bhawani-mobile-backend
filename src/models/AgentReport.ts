import { Scopes, Table } from 'sequelize-typescript';
import { Op, fn, literal } from 'sequelize';
import Account from './Account';
import Agent from './Agent';
import { Member } from './Member';

@Scopes(() => ({
    crpbInRange: (
        startDate: string,
        endDate: string,
        branch_id?: number,
        agent_id?: number,
    ) => {
        const levelExpressions = [];

        for (let level = 0; level <= 10; level++) {
            levelExpressions.push([
                literal(`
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
            // ${agent_id ? `AND accounts.agent_id = ${agent_id}` : ''}
            // ${branch_id ? `AND accounts.branch_id = ${branch_id}` : ''}
          )
        `),
                `level_${level}_crpb`,
            ]);
        }

        const otherFieldsExpression = [
            [
                literal(
                    '(SELECT name FROM members WHERE members.id = AgentReport.member_id)',
                ),
                'member_name',
            ],
        ];

        return {
            attributes: {
                include: [...levelExpressions, ...otherFieldsExpression],
            },
            group: ['AgentReport.id'],
        };
    },
}))
@Table
export class AgentReport extends Agent {}
