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
        const branch_id = previousData.fetchOptions['branch_id'];
        const minSelfBusiness =
            previousData.fetchOptions['minSelfBusiness'] || 5000;
        const minTeamBusiness =
            previousData.fetchOptions['minTeamBusiness'] || 5000;

        const agent_id = previousData.fetchOptions['agent_id'];
        const sponsor_id = previousData.fetchOptions['sponsor_id'];
        let agentCondition = '';
        if (agent_id) {
            agentCondition = `AND ag.id = ${agent_id}`;
        } else if (sponsor_id) {
            agentCondition = `AND ag.sponsor_id = ${sponsor_id}`;
        }
        const branchCondition = branch_id
            ? `AND EXISTS (SELECT 1 FROM accounts a WHERE a.agent_id = ag.id AND a.branch_id = ${branch_id})`
            : '';

        const levels = 10;
        const levelCrpbExpressions: string[] = [];
        const levelBusinessExpressions: string[] = [];
        const levelCountExpressions: string[] = [];

        for (let level = 1; level <= levels; level++) {
            const levelAlias = `level${level}Agent`;
            const joinCondition = Array.from({ length: level }, (_, i) => {
                const parentAlias = `parent${i + 1}Agent`;
                return `INNER JOIN agents AS ${parentAlias} ON ${
                    i === 0
                        ? `${levelAlias}.sponsor_id = ${parentAlias}.id`
                        : `parent${i}Agent.sponsor_id = ${parentAlias}.id`
                }`;
            }).join(' ');

            levelCrpbExpressions.push(`
                COALESCE((
                    SELECT SUM(accounts.scheme_json->>'$.CRPB' * accounts.Amount / 100)
                    FROM accounts
                    INNER JOIN agents AS ${levelAlias} ON accounts.agent_id = ${levelAlias}.id
                    ${joinCondition}
                    WHERE ${levelAlias}.sponsor_id = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                ), 0)
            `);
            levelBusinessExpressions.push(`
                COALESCE((
                    SELECT SUM(accounts.Amount)
                    FROM accounts
                    INNER JOIN agents AS ${levelAlias} ON accounts.agent_id = ${levelAlias}.id
                    ${joinCondition}
                    WHERE ${levelAlias}.sponsor_id = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                ), 0)
            `);
            levelCountExpressions.push(`
                COALESCE((
                    SELECT COUNT(*)
                    FROM accounts
                    INNER JOIN agents AS ${levelAlias} ON accounts.agent_id = ${levelAlias}.id
                    ${joinCondition}
                    WHERE ${levelAlias}.sponsor_id = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                ), 0)
            `);
        }

        const levelCrpbExpression = levelCrpbExpressions.join(' + ');
        const levelBusinessExpression = levelBusinessExpressions.join(' + ');
        const levelCountExpression = levelCountExpressions.join(' + ');

        const promotionCondition = `
            CASE 
                WHEN 
                    (
                        SELECT SUM(accounts.Amount)
                        FROM accounts
                        WHERE accounts.agent_id = ag.id
                        AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                        AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                    ) >= (SELECT total_crpb FROM cadres cadre WHERE cadre.id = ag.cadre_id)
                AND
                    (
                        SELECT COUNT(*)
                        FROM accounts
                        WHERE accounts.agent_id = ag.id
                        AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                        AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                    ) >= (SELECT req_under FROM cadres cadre WHERE cadre.id = ag.cadre_id)
                THEN 'Eligible for Promotion'
                ELSE 'Not Eligible for Promotion'
            END AS promotion_status
        `;

        let havingCondition = '';
        if (minSelfBusiness > 0 || minTeamBusiness > 0) {
            havingCondition = 'HAVING ';
            if (minSelfBusiness > 0) {
                havingCondition += `selfBusiness >= ${minSelfBusiness} `;
            }
            if (minSelfBusiness > 0 && minTeamBusiness > 0) {
                havingCondition += 'AND ';
            }
            if (minTeamBusiness > 0) {
                havingCondition += `total_group_business >= ${minTeamBusiness} `;
            }
        }

        const sql = `
            SELECT 
                ag.id,
                ag.AccountNumber,
                ag.code_no,
                ag.created_at,
                (SELECT name FROM cadres WHERE cadres.id = ag.cadre_id) AS cadre_name,
                (SELECT name FROM cadres WHERE cadres.id = (SELECT nextcadre_id FROM cadres WHERE cadres.id = ag.cadre_id)) AS next_cadre,
                (SELECT name FROM members WHERE members.id = ag.member_id) AS member_name,
                (SELECT PhoneNos FROM members WHERE members.id = ag.member_id) AS PhoneNos,
                (
                    SELECT SUM(accounts.scheme_json->>'$.CRPB' * accounts.Amount / 100)
                    FROM accounts
                    WHERE accounts.agent_id = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                ) AS level_0_crpb,
                (
                    SELECT SUM(accounts.Amount)
                    FROM accounts
                    WHERE accounts.agent_id = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                ) AS level_0_business,
                (${levelCrpbExpression}) AS total_group_crpb,
                (${levelBusinessExpression}) AS total_group_business,
                (${levelCountExpression}) AS total_group_count,
                ${promotionCondition},
                (
                    SELECT SUM(accounts.Amount)
                    FROM accounts
                    WHERE accounts.agent_id = ag.id
                    AND accounts.created_at BETWEEN '${from_date}' AND '${to_date}'
                    AND accounts.scheme_type IN ('DDS', 'FixedAndMis', 'Recurring')
                ) AS selfBusiness
            FROM agents AS ag
            
            WHERE 1=1
            ${agentCondition}
            ${branchCondition}
            GROUP BY ag.id
            ${havingCondition}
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
