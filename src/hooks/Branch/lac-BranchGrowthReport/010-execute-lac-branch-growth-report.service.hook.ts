import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACBranchGrowthReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        try {
            const tillDate =
                new MyDate(previousData.fetchOptions['to_date']).toString() +
                ' 23:59:59';
            const financialYear = new MyDate(tillDate).getFinancialYear('both');
            const financialYearStartDate = financialYear.startDate;
            const financialYearEndDate = financialYear.endDate;

            const previousFinancialYearEndDate =
                new MyDate(financialYearStartDate).addDays(-1).toString() +
                ' 23:59:59';

            const productType = previousData.fetchOptions['product'];
            const accountType = previousData.fetchOptions['account_type'];

            const depositType = ['Recurring', 'DDS', 'FD', 'MIS', 'Saving'];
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

            let filedType = [];
            if (!accountType) {
                filedType = [...depositType, ...loanType];
            } else if (accountType === 'Loan' && productType === 'All') {
                filedType = loanType;
            } else if (accountType === 'Deposit' && productType === 'All') {
                filedType = depositType;
            } else if (
                typeof productType === 'string' &&
                productType.trim() !== ''
            ) {
                filedType = [productType];
            }

            const conditions = [];
            if (filedType.length > 0) {
                const filedTypeList = filedType
                    .map((type) => `'${type}'`)
                    .join(',');
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }
            const accountConditions =
                conditions.length > 0 ? `${conditions.join(' AND ')}` : '';

            const sql = `
            SELECT 
                b.id AS branch_id,
                b.name AS branch_name,
                SUM(COALESCE(tr.total_Amount_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) AS total_Amount_Cr,
                SUM(COALESCE(tr.total_Amount_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS total_Amount_Dr,
                SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) AS total_PreviousFY_Cr,
                SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0)) AS total_PreviousFY_Dr,
                (
                    SUM(COALESCE(tr.total_PreviousFY_Cr, 0) + COALESCE(a.OpeningBalanceCr, 0)) -
                    SUM(COALESCE(tr.total_PreviousFY_Dr, 0) + COALESCE(a.OpeningBalanceDr, 0))
                ) AS PreviousFY_Balance
            FROM 
                branches AS b
            LEFT JOIN (
                SELECT 
                    account_id,
                    branch_id,
                    SUM(CASE WHEN created_at <= '${tillDate}' THEN amountCr ELSE 0 END) AS total_Amount_Cr,
                    SUM(CASE WHEN created_at <= '${tillDate}' THEN amountDr ELSE 0 END) AS total_Amount_Dr,
                    SUM(CASE WHEN created_at <= '${previousFinancialYearEndDate}' THEN amountCr ELSE 0 END) AS total_PreviousFY_Cr,
                    SUM(CASE WHEN created_at <= '${previousFinancialYearEndDate}' THEN amountDr ELSE 0 END) AS total_PreviousFY_Dr
                FROM 
                    transaction_row
                GROUP BY 
                    account_id, branch_id
            ) tr ON b.id = tr.branch_id
            LEFT JOIN accounts a ON a.id = tr.account_id
            WHERE 
            ${accountConditions}
            GROUP BY 
            b.id, b.name
            HAVING 
                PreviousFY_Balance <> 0
            `;

            const data = await this.sequelize.query(sql, {
                type: QueryTypes.SELECT,
            });

            return {
                count: data.length,
                rows: data,
            };
        } catch (error) {
            console.error('Error executing report:', error.message);
            throw error;
        }
    }
}
