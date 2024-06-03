import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class LACAgentCRPBAndPromotionReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        console.log('previousData', previousData.fetchOptions);
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'];
        const agent_id = previousData.fetchOptions['agent_id'];

        const levels = 10;
        const levelExpressions: string[] = [];
        const businessExpressions: string[] = [];

        for (let level = 0; level <= levels; level++) {
            const levelJoinConditions = Array.from(
                { length: level },
                (_, i) => {
                    const joinAlias = `parent${i + 1}Agent`;
                    const joinCondition =
                        i === 0
                            ? `level${level}Agent.sponsor_id = ${joinAlias}.id`
                            : `parent${i}Agent.sponsor_id = ${joinAlias}.id`;
                    return `INNER JOIN agents AS ${joinAlias} ON ${joinCondition}`;
                },
            ).join(' ');

            const levelExpression = `
                (
                    SELECT SUM(accounts.scheme_json->>'$.CRPB' * accounts.Amount / 100)
                    FROM accounts
                    ${
                        level > 0
                            ? `INNER JOIN agents AS level${level}Agent ON accounts.agent_id = level${level}Agent.id`
                            : ''
                    }
                    ${levelJoinConditions}
                    WHERE ${
                        level > 0
                            ? `level${level}Agent.sponsor_id`
                            : 'accounts.agent_id'
                    } = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                ) AS level_${level}_crpb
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
                    ${levelJoinConditions}
                    WHERE ${
                        level > 0
                            ? `level${level}Agent.sponsor_id`
                            : 'accounts.agent_id'
                    } = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                ) AS level_${level}_business
            `;
            levelExpressions.push(levelExpression);
            businessExpressions.push(businessExpression);
        }

        const levelSumExpression = levelExpressions
            .slice(1)
            .map(
                (expr) =>
                    `COALESCE(${expr.match(/AS level_(\d+)_crpb/)[0]}, 0)`,
            )
            .join(' + ');

        const businessSumExpression = businessExpressions
            .slice(1)
            .map(
                (expr) =>
                    `COALESCE(${expr.match(/AS level_(\d+)_business/)[0]}, 0)`,
            )
            .join(' + ');

        const sql = `
            SELECT 
                ag.id,
                (SELECT name FROM members WHERE members.id = ag.member_id) AS member_name,
                ${levelExpressions.join(', ')},
                ${businessExpressions.join(', ')},
                (${levelSumExpression}) AS total_crpb,
                (${businessSumExpression}) AS total_business
            FROM agents AS ag
            WHERE ${agent_id ? `ag.id = ${agent_id}` : `1=1`}
            GROUP BY ag.id
        `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
        };
    }
}
