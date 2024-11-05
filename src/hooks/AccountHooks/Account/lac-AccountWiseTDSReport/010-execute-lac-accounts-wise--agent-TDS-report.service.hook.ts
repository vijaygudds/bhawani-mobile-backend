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
export class LACAccountWiseAgentTDSReport extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const from_date = new MyDate(
                previousData.fetchOptions['from_date'],
            ).toString();
            const to_date =
                new MyDate(previousData.fetchOptions['to_date']).toString() +
                ' 23:59:59';
            const agent_id = previousData.fetchOptions['agent_id'];
            let account_type = previousData.fetchOptions['account_type'];

            const defaultAccountTypes = ['Recurring', 'DDS', 'FD', 'MIS'];

            const loanAccountTypes = await this.configModel.findAll({
                attributes: ['config_value'],
                where: { config_key: 'ACCOUNT_TYPE' },
            });
            const loanType = loanAccountTypes.flatMap((config) => {
                if (Array.isArray(config.config_value)) {
                    return config.config_value.map(
                        (item: { value: string }) => item.value,
                    );
                } else {
                    console.error(
                        'config_value is not an array:',
                        config.config_value,
                    );
                    return [];
                }
            });

            if (
                !account_type ||
                (Array.isArray(account_type) && account_type.length === 0)
            ) {
                account_type = [...defaultAccountTypes, ...loanType];
            } else if (account_type === 'Loan') {
                account_type = loanAccountTypes;
            } else if (typeof account_type === 'string') {
                account_type = [account_type];
            }

            const conditions = [];

            if (agent_id) {
                conditions.push(`at.agent_id = ${agent_id}`);
            }

            if (from_date && to_date) {
                conditions.push(
                    `at.created_at BETWEEN '${from_date}' AND '${to_date}'`,
                );
            }

            // if (account_type && account_type.length > 0) {
            //     conditions.push(
            //         `a.account_type IN ('${account_type.join("','")}')`,
            //     );
            // }
            if (account_type && account_type.length > 0) {
                conditions.push(
                    `(a.account_type IN ('${account_type.join(
                        "','",
                    )}') OR at.related_account_id IS NULL)`,
                );
            }

            const accountConditions =
                conditions.length > 0
                    ? `WHERE ${conditions.join(' AND ')}`
                    : '';

            const sql = `
                SELECT 
                    at.id AS tds_id,
                    (SELECT accm.name FROM members AS accm WHERE accm.id = a.member_id) AS member_name,
                    (SELECT a.AccountNumber FROM accounts AS a WHERE a.id = at.related_account_id) AS related_account,
                    at.created_at AS deposit_date,
                    at.total_commission,
                    at.tds,
                    at.net_commission,
                    at.gst,
                    (SELECT b.name FROM branches AS b WHERE b.id = a.branch_id) AS branch_name,
                    (SELECT a.account_type FROM accounts AS a WHERE a.id = at.related_account_id) AS account_type,
                    (SELECT am.name FROM members AS am JOIN agents AS ag ON ag.member_id = am.id WHERE ag.id = a.agent_id) AS agent_name,
                    (SELECT am.PanNo FROM members AS am JOIN agents AS ag ON ag.member_id = am.id WHERE ag.id = a.agent_id) AS agent_pan_no
                FROM 
                    agent_tds AS at
                LEFT JOIN accounts AS a ON a.id = at.related_account_id
                ${accountConditions}
                GROUP BY 
                    at.id;
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            const sumSql = `
            SELECT 
                SUM(at.tds) AS total_tds,
                SUM(at.net_commission) AS total_net_commission,
                SUM(at.total_commission) AS commission_total,
                SUM(at.gst) AS total_gst
            FROM 
                agent_tds AS at
            LEFT JOIN accounts AS a ON a.id = at.related_account_id
            ${accountConditions}
        `;

            const sumData = await this.sequelize.query(sumSql, {
                type: QueryTypes.SELECT,
            });

            return {
                count: data.length,
                rows: data,
                sumRows: sumData[0],
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
