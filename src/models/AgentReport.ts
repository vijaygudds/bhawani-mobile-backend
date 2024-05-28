import { Scopes, Table } from 'sequelize-typescript';
import { Op, fn, literal } from 'sequelize';
import Account from './Account';
import Agent from './Agent';

@Scopes(() => ({
    crpbInRange: (startDate: string, endDate: string) => {
        const levelExpressions = [];

        for (let level = 1; level <= 10; level++) {
            const levelAlias = `level${level}Agent`;
            const joinStatements = Array.from({ length: level }, (_, i) => {
                const prevLevelAlias = i === 0 ? 'thisAgent' : `level${i}Agent`;
                return `INNER JOIN agents AS level${
                    i + 1
                }Agent ON ${prevLevelAlias}.id = level${i + 1}Agent.sponsor_id`;
            }).join(' ');

            levelExpressions.push([
                literal(`
                    (
                        SELECT SUM(accounts.scheme_json->>'$.CRPB' * accounts.Amount / 100)
                        FROM accounts
                        ${joinStatements}
                        INNER JOIN agents AS ${levelAlias} ON accounts.agent_id = ${levelAlias}.id
                        WHERE ${levelAlias}.sponsor_id = thisAgent.id
                        AND accounts.created_at BETWEEN '${startDate}' AND '${endDate}'
                    )
                `),
                `level_${level}_crpb`,
            ]);
        }

        return {
            attributes: {
                include: [
                    [
                        fn(
                            'SUM',
                            literal(
                                `accounts.scheme_json->>'$.CRPB' * accounts.Amount / 100`,
                            ),
                        ),
                        'self_crpb',
                    ],
                    ...levelExpressions,
                ],
            },
            include: [
                {
                    model: Account,
                    attributes: [],
                    where: {
                        created_at: {
                            [Op.between]: [startDate, endDate],
                        },
                    },
                },
            ],
            group: ['AgentReport.id'],
        };
    },
}))
@Table
export class AgentReport extends Agent {}
