import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import StockTransaction from 'src/models/Stock/StockTransaction';
import TransactionTemplate from 'src/models/Stock/StockTransactionTemplate';

@Injectable()
export class LACStockItemsQtyCalculate extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(StockTransaction)
        private stockTransaction: typeof StockTransaction,
        @InjectModel(TransactionTemplate)
        private stockTransactionTemplate: typeof TransactionTemplate,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const {
            limit,
            offset,
            sortBy,
            sortByDescending,
            item_id,
            branch_id,
            category_id,
            container_id,
            container_row_id,
            is_active,
            staff_id,
            dealer_id,
            agent_id,
            assets,
            // to_date,
        } = previousData.fetchOptions as any;
        const as_on_date = previousData.fetchOptions['as_on_date']
            ? previousData.fetchOptions['as_on_date'] + ' 23:59:59'
            : undefined;
        const filters = {
            item_id,
            branch_id,
            category_id,
            container_id,
            container_row_id,
            is_active,
            staff_id,
            dealer_id,
            agent_id,
            assets,
            as_on_date,
            limit,
            offset,
        };
        console.log('is_active', is_active);
        // throw new Error('is_active');
        // Individual quantity expressions without signs
        const quantityExpressions = [
            this.buildQuantityExpression('Opening', [1], filters),
            this.buildQuantityExpression('Purchase', [2], filters),
            this.buildQuantityExpression('Purchase_Return', [3], filters),
            this.buildLocationSpecificExpression(
                'Internal_Move_In',
                [4],
                filters,
                'to',
            ),
            this.buildLocationSpecificExpression(
                'Internal_Move_Out',
                [4],
                filters,
                'from',
            ),
            this.buildLocationSpecificExpression(
                'Branch_Transfer_In',
                [5],
                filters,
                'to',
                false,
                true,
            ),
            this.buildLocationSpecificExpression(
                'Branch_Transfer_Out',
                [5],
                filters,
                'from',
                false,
                true,
            ),
            this.buildQuantityExpression('Issued', [6], filters),
            this.buildQuantityExpression('Consumed', [7], filters),
            this.buildQuantityExpression('Dead', [10], filters),
            this.buildQuantityExpression('Submitted', [8], filters),
        ];

        // Net stock calculation with correct number of arguments
        const netStockExpression = `
         COALESCE((${this.buildQuantityExpression(
             'Opening',
             [1],
             filters,
             true,
             false,
         )}), 0) +
         COALESCE((${this.buildQuantityExpression(
             'Purchase',
             [2],
             filters,
             true,
             false,
         )}), 0) +
         COALESCE((${this.buildLocationSpecificExpression(
             'Internal_Move_In',
             [4],
             filters,
             'to',
             true,
             false,
         )}), 0) +
         COALESCE((${this.buildLocationSpecificExpression(
             'Branch_Transfer_In',
             [5],
             filters,
             'to',
             false,
             false,
         )}), 0)  -
         COALESCE((${this.buildQuantityExpression(
             'Purchase_Return',
             [3],
             filters,
             true,
             false,
         )}), 0) -
         COALESCE((${this.buildLocationSpecificExpression(
             'Internal_Move_Out',
             [4],
             filters,
             'from',
             true,
             false,
         )}), 0)  -
         COALESCE((${this.buildLocationSpecificExpression(
             'Branch_Transfer_Out',
             [5],
             filters,
             'from',
             false,
             false,
         )}), 0) -
         COALESCE((${this.buildQuantityExpression(
             'Issued',
             [6],
             filters,
             true,
             false,
         )}), 0) -
         COALESCE((${this.buildQuantityExpression(
             'Consumed',
             [7],
             filters,
             true,
             false,
         )}), 0)  +
         COALESCE((${this.buildQuantityExpression(
             'Submitted',
             [8],
             filters,
             true,
             false,
         )}), 0)
     `;
        /* -
         COALESCE((${this.buildQuantityExpression(
             'Dead',
             [10],
             filters,
             true,
             false,
         )}), 0) */

        let dynamicSql = `
            SELECT 
                item.id AS item_id,
                item.name AS item_name,
                item.code AS item_code,
                (SELECT
                        CASE 
                            WHEN item.is_active = 1 THEN 'YES'
                            ELSE 'NO'
                    END ) AS is_active,
                (SELECT
                        CASE 
                            WHEN item.is_fixed_asset = 1 THEN 'YES'
                            ELSE 'NO'
                    END ) AS is_fixed_asset,
                category.id AS category_id,
                category.name AS category_name,
              --  COALESCE((SELECT rate FROM stocknew_transactions WHERE item_id = item.id AND transaction_template_type_id IN (1,2)  ORDER BY id DESC LIMIT 1) / (SELECT qty FROM stocknew_transactions WHERE item_id = item.id AND transaction_template_type_id IN (1,2) ORDER BY id DESC LIMIT 1), 0) AS latest_rate,
                COALESCE((SELECT rate FROM stocknew_transactions WHERE item_id = item.id AND transaction_template_type_id IN (1,2)  ORDER BY id DESC LIMIT 1), 0) AS latest_rate,
               -- COALESCE((SELECT qty FROM stocknew_transactions WHERE item_id = item.id AND transaction_template_type_id IN (1,2) ORDER BY id DESC LIMIT 1), 0) AS latest_quantity,
                ${quantityExpressions.join(', ')},
                ${netStockExpression} AS net_stock,
                ROUND(
                    COALESCE((SELECT rate FROM stocknew_transactions WHERE item_id = item.id AND transaction_template_type_id IN (1,2) ORDER BY id DESC LIMIT 1), 0) * 
                    (${netStockExpression}), 2
                ) AS avg_amount
                
                
                
            FROM 
                stocknew_items item
            LEFT JOIN 
                stocknew_category category ON item.category_id = category.id
            LEFT JOIN 
                stocknew_transactions st ON st.item_id = item.id
            LEFT JOIN 
                stocknew_transactiontemplate tt ON st.transaction_template_type_id = tt.id
            WHERE 1=1
            
        `;

        dynamicSql += this.appendWhereClause(filters);
        dynamicSql += ` GROUP BY item.id, category.id`;
        dynamicSql += ` HAVING net_stock > 0`;
        dynamicSql += this.appendOrderByClause(sortBy, sortByDescending);
        dynamicSql += this.appendLimitOffsetClause(filters);

        const report = await this.sequelize.query(dynamicSql, {
            type: QueryTypes.SELECT,
            replacements: filters,
        });

        // const sumSql = `
        //             SELECT
        //                 SUM(COALESCE(CAST(latest_rate AS DECIMAL(15,2)), 0)) AS total_rate,
        //                 SUM(COALESCE(CAST(avg_amount AS DECIMAL(15,2)), 0)) AS total_amount
        //             FROM (
        //                 ${dynamicSql}
        //             ) AS subquery;
        //         `;

        // const totals = await this.sequelize.query(sumSql, {
        //     type: QueryTypes.SELECT,
        //     replacements: { filters },
        // });
        // console.log('Generated SQL Query:', dynamicSql);
        // console.log('Filters applied:', filters);
        return {
            count: report.length,
            rows: report,
            // totals: totals[0],
        };
    }

    private buildLocationSpecificExpression(
        name: string,
        transactionTypes: number[],
        filters: any,
        locationType: 'to' | 'from',
        skipGroupBy: boolean = false,
        includeAlias: boolean = true,
    ): string {
        let expression = `SUM(IF(tt.id IN (${transactionTypes.join(',')})`;

        if (!skipGroupBy) {
            // if (filters.branch_id)
            //     expression += ` AND st.${locationType}_branch_id = :branch_id`;
            // if (filters.container_id)
            //     expression += ` AND st.${locationType}_container_id = :container_id`;
            // if (filters.container_row_id)
            //     expression += ` AND st.${locationType}_container_row_id = :container_row_id`;
            if (filters.staff_id)
                expression += ` AND st.${locationType}_staff_id = :staff_id`;
            if (filters.dealer_id)
                expression += ` AND st.${locationType}_dealer_id = :dealer_id`;
            if (filters.agent_id)
                expression += ` AND st.${locationType}_agent_id = :agent_id`;
            if (locationType === 'to') {
                if (filters.branch_id)
                    expression += ` AND st.to_branch_id = :branch_id`;
                if (filters.container_id)
                    expression += ` AND st.to_container_id = :container_id`;
                if (filters.container_row_id)
                    expression += ` AND st.to_container_row_id = :container_row_id`;
                // Add additional conditions as needed
            } else if (locationType === 'from') {
                if (filters.branch_id)
                    expression += ` AND st.from_branch_id = :branch_id`;
                if (filters.container_id)
                    expression += ` AND st.from_container_id = :container_id`;
                if (filters.container_row_id)
                    expression += ` AND st.from_container_row_id = :container_row_id`;
                // Add additional conditions as needed
            }
        }

        expression += `, st.qty, 0))`;

        if (includeAlias) {
            expression += ` AS ${name.toLowerCase()}_qty`;
        }

        return expression;
    }

    private buildQuantityExpression(
        name: string,
        transactionTypes: number[],
        filters: any,
        skipGroupBy: boolean = false,
        includeAlias: boolean = true,
    ): string {
        let expression = `SUM(IF(tt.id IN (${transactionTypes.join(',')})`;

        if (!skipGroupBy) {
            if (filters.branch_id)
                expression += ` AND (st.from_branch_id = :branch_id OR st.to_branch_id = :branch_id)`;
            if (filters.container_id)
                expression += ` AND (st.from_container_id = :container_id OR st.to_container_id = :container_id)`;
            if (filters.container_row_id)
                expression += ` AND (st.from_container_row_id = :container_row_id OR st.to_container_row_id = :container_row_id)`;
            if (filters.staff_id)
                expression += ` AND (st.from_staff_id = :staff_id OR st.to_staff_id = :staff_id)`;
            if (filters.dealer_id)
                expression += ` AND (st.from_dealer_id = :dealer_id OR st.to_dealer_id = :dealer_id)`;
            if (filters.agent_id)
                expression += ` AND (st.from_agent_id = :agent_id OR st.to_agent_id = :agent_id)`;
        }

        expression += `, st.qty, 0))`;

        if (includeAlias) {
            expression += ` AS ${name.toLowerCase()}_qty`;
        }

        return expression;
    }

    private appendWhereClause(filters: any): string {
        let whereClause = '';
        if (filters.is_active !== undefined)
            whereClause += ` AND item.is_active = :is_active`;
        if (filters.category_id)
            whereClause += ` AND item.category_id = :category_id`;
        if (filters.item_id) whereClause += ` AND item.id = :item_id`;
        // if (filters.from_date)
        //     whereClause += ` AND st.created_at >= :from_date`;
        if (filters.as_on_date)
            whereClause += ` AND st.created_at < :as_on_date`;
        if (filters.branch_id)
            whereClause += ` AND (st.from_branch_id = :branch_id OR st.to_branch_id = :branch_id)`;
        if (filters.assets !== null) {
            switch (filters.assets) {
                case 'Exclude':
                    whereClause += ` AND item.is_fixed_asset = 0 `;
                    // console.log('filters.assets', filters.assets);
                    break;
                case 'Only':
                    whereClause += ` AND (item.is_fixed_asset = 1 )`;
                    break;
            }
        }
        // if (filters.container_id)
        //     whereClause += ` AND (st.from_container_id = :container_id OR st.to_container_id = :container_id)`;
        // if (filters.container_row_id)
        //     whereClause += ` AND (st.from_container_row_id = :container_row_id OR st.to_container_row_id = :container_row_id)`;
        // if (filters.staff_id)
        //     whereClause += ` AND (st.from_staff_id = :staff_id OR st.to_staff_id = :staff_id)`;
        // if (filters.dealer_id)
        //     whereClause += ` AND (st.from_dealer_id = :dealer_id OR st.to_dealer_id = :dealer_id)`;
        // if (filters.agent_id)
        //     whereClause += ` AND (st.from_agent_id = :agent_id OR st.to_agent_id = :agent_id)`;
        return whereClause;
    }

    private appendOrderByClause(
        sortBy: string,
        sortByDescending: boolean,
    ): string {
        if (sortBy) {
            return ` ORDER BY ${sortBy} ${sortByDescending ? 'DESC' : 'ASC'}`;
        }
        return ` ORDER BY item.id ASC`;
    }

    private appendLimitOffsetClause(filters: any): string {
        let clause = '';
        if (filters.limit && !isNaN(filters.limit) && filters.limit > 0) {
            clause += ` LIMIT :limit`;
            if (
                filters.offset &&
                !isNaN(filters.offset) &&
                filters.offset >= 0
            ) {
                clause += ` OFFSET :offset`;
            }
        }
        return clause;
    }
}
