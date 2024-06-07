import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACRDANDDSAccountEmiDueListReport extends BaseHook {
    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const tillDate =
                new MyDate(previousData.fetchOptions['to_date']).toString() +
                ' 23:59:59';
            const accountType = previousData.fetchOptions['account_type'];

            const conditions = [];
            const accountConditions =
                // conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';
                conditions.length > 0 ? `${conditions.join(' AND ')}` : '';

            // const trTypes = Object.values(filedType).join(',');

            // const sql = `
            // SELECT 
                
                
            //     SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountCr ELSE 0 END) AS totalAmountCr,
            //     SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountDr ELSE 0 END) AS totalAmountDr,
            //     (a.openingBalanceCr + SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountCr ELSE 0 END) - (a.openingBalanceDr + SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountDr ELSE 0 END))) AS PreviousFYBalance,
            //     (a.openingBalanceCr + SUM(CASE WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${tillDate}' THEN tr.amountCr ELSE 0 END) - (a.openingBalanceDr + SUM(CASE WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${tillDate}' THEN tr.amountDr ELSE 0 END))) AS tillDateBalance

            // FROM 
            //     accounts AS a
            // LEFT JOIN premiums emi ON a.id = emi.account_id
            // LEFT JOIN transactions t ON a.id = t.reference_id
            // WHERE 
            // ${accountConditions}
            // `;

            // const data = await this.sequelize.query(sql, {
            //     type: QueryTypes.SELECT,
            // });

            // return {
            //     count: data.length,
            //     rows: data,
            // };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
