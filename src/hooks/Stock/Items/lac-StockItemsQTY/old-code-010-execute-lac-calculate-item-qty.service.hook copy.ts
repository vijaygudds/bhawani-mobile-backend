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
        // console.log('Stock Executing', previousData);
        // throw new Error('Stock Exec');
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
            from_date,
            to_date,
        } = previousData.fetchOptions as any;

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
            from_date,
            to_date,
            limit,
            offset,
        };

        const quantityExpressions = [
            this.buildQuantityExpression('Opening', [1], filters),
            this.buildQuantityExpression('Purchase', [2], filters),
            this.buildQuantityExpression('Purchase_Return', [3], filters, true),
            this.buildQuantityExpression('Issued', [6], filters),
            this.buildQuantityExpression('Consumed', [7], filters),
            this.buildQuantityExpression('Dead', [10], filters),
            this.buildQuantityExpression('Submitted', [8, 9], filters),
        ];

        const netStockExpression = `
            (${this.buildQuantityExpression(
                'Opening',
                [1],
                filters,
                false,
                true,
                false,
            )}) +
            (${this.buildQuantityExpression(
                'Purchase',
                [2],
                filters,
                false,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Purchase_Return',
                [3],
                filters,
                true,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Issued',
                [6],
                filters,
                false,
                true,
                false,
            )}) +
            (${this.buildQuantityExpression(
                'Submitted',
                [8, 9],
                filters,
                false,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Consumed',
                [7],
                filters,
                false,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Dead',
                [10],
                filters,
                false,
                true,
                false,
            )})
            AS net_stock
        `;

        const availableStockExpression = `
            (${this.buildQuantityExpression(
                'Opening',
                [1],
                filters,
                false,
                true,
                false,
            )}) +
            (${this.buildQuantityExpression(
                'Purchase',
                [2],
                filters,
                false,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Purchase_Return',
                [3],
                filters,
                true,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Issued',
                [6],
                filters,
                false,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Consumed',
                [7],
                filters,
                false,
                true,
                false,
            )}) -
            (${this.buildQuantityExpression(
                'Dead',
                [10],
                filters,
                false,
                true,
                false,
            )})
            AS available_stock
        `;

        let dynamicSql = `
            SELECT 
                item.id AS item_id,
                item.name AS item_name,
                item.code AS item_code,
                item.is_active,
                item.is_fixed_asset,
                category.id AS category_id,
                category.name AS category_name,
                ${quantityExpressions.join(', ')},
                ${netStockExpression},
                ${availableStockExpression}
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

        dynamicSql += this.appendOrderByClause(sortBy, sortByDescending);
        dynamicSql += this.appendLimitOffsetClause(filters);

        const report = await this.sequelize.query(dynamicSql, {
            type: QueryTypes.SELECT,
            replacements: filters,
        });

        return {
            count: report.length,
            rows: report,
        };
    }

    private buildQuantityExpression(
        name: string,
        transactionTypes: number[],
        filters: any,
        isSubtract: boolean = false,
        skipGroupBy: boolean = false,
        includeAlias: boolean = true,
    ): string {
        const operator = isSubtract ? '-' : '+';
        const locationCheck = isSubtract ? 'from' : 'to';

        let expression = `SUM(IF(tt.id IN (${transactionTypes.join(',')})`;

        if (!skipGroupBy) {
            if (filters.branch_id)
                expression += ` AND st.${locationCheck}_branch_id = :branch_id`;
            if (filters.container_id)
                expression += ` AND st.${locationCheck}_container_id = :container_id`;
            if (filters.container_row_id)
                expression += ` AND st.${locationCheck}_container_row_id = :container_row_id`;
            if (filters.staff_id)
                expression += ` AND st.${locationCheck}_staff_id = :staff_id`;
            if (filters.dealer_id)
                expression += ` AND st.${locationCheck}_dealer_id = :dealer_id`;
            if (filters.agent_id)
                expression += ` AND st.${locationCheck}_agent_id = :agent_id`;
        }

        expression += `, ${operator}st.qty, 0))`;

        if (includeAlias) {
            expression += ` AS ${name.toLowerCase()}_qty`;
        }
        console.log('expression', expression);
        return expression;
    }

    private appendWhereClause(filters: any): string {
        let whereClause = '';
        if (filters.is_active !== undefined)
            whereClause += ` AND item.is_active = :is_active`;
        if (filters.category_id)
            whereClause += ` AND item.category_id = :category_id`;
        if (filters.item_id) whereClause += ` AND item.id = :item_id`;
        if (filters.from_date)
            whereClause += ` AND st.created_at >= :from_date`;
        if (filters.to_date) whereClause += ` AND st.created_at <= :to_date`;
        if (filters.branch_id)
            whereClause += ` AND (st.from_branch_id = :branch_id OR st.to_branch_id = :branch_id)`;
        if (filters.container_id)
            whereClause += ` AND (st.from_container_id = :container_id OR st.to_container_id = :container_id)`;
        if (filters.container_row_id)
            whereClause += ` AND (st.from_container_row_id = :container_row_id OR st.to_container_row_id = :container_row_id)`;
        if (filters.staff_id)
            whereClause += ` AND (st.from_staff_id = :staff_id OR st.to_staff_id = :staff_id)`;
        if (filters.dealer_id)
            whereClause += ` AND (st.from_dealer_id = :dealer_id OR st.to_dealer_id = :dealer_id)`;
        if (filters.agent_id)
            whereClause += ` AND (st.from_agent_id = :agent_id OR st.to_agent_id = :agent_id)`;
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
