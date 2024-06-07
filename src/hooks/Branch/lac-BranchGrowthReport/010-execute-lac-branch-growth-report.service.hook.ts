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

            console.log('Financial Year Start Date', financialYearStartDate);
            console.log('Financial Year End Date', financialYearEndDate);
            console.log('Current Date', tillDate);
            console.log(
                'Previous Financial Year End Date',
                previousFinancialYearEndDate,
            );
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
            // console.log('accountType', accountType);
            // console.log('deposittype', depositType);
            // console.log('loanAccountTypes', loanType);
            let filedType = [];
            if (!accountType) {
                filedType = [...depositType, ...loanType];
                console.log('filedType', filedType);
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

            console.log('filedType', filedType);
            // throw new Error('cdsd');
            const conditions = [];
            if (filedType.length > 0) {
                const filedTypeList = filedType
                    .map((type) => `'${type}'`)
                    .join(',');
                conditions.push(`a.account_type IN (${filedTypeList})`);
            }
            const accountConditions =
                // conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';
                conditions.length > 0 ? `${conditions.join(' AND ')}` : '';

            // const trTypes = Object.values(filedType).join(',');

            const sql = `
            SELECT 
                b.name AS branch_name,
                a.openingBalanceCr AS OpeningBalanceCr,
                a.openingBalanceDr AS OpeningBalanceDr,
                SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountCr ELSE 0 END) AS totalAmountCr,
                SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountDr ELSE 0 END) AS totalAmountDr,
                (a.openingBalanceCr + SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountCr ELSE 0 END) - (a.openingBalanceDr + SUM(CASE WHEN tr.created_at <= '${previousFinancialYearEndDate}' THEN tr.amountDr ELSE 0 END))) AS PreviousFYBalance,
                (a.openingBalanceCr + SUM(CASE WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${tillDate}' THEN tr.amountCr ELSE 0 END) - (a.openingBalanceDr + SUM(CASE WHEN tr.created_at BETWEEN '${financialYearStartDate}' AND '${tillDate}' THEN tr.amountDr ELSE 0 END))) AS tillDateBalance

            FROM 
                branches AS b
            LEFT JOIN accounts a ON b.id = a.branch_id
            LEFT JOIN transaction_row tr ON a.id = tr.account_id
            WHERE 
            ${accountConditions}
            GROUP BY 
            b.id
            HAVING 
                PreviousFYBalance <> 0
            `;
            // LEFT JOIN transactions t ON a.id = t.reference_id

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
