import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import StockTransaction from 'src/models/Stock/StockTransaction';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';

@Injectable()
export class StockBalanceReportHook extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        @InjectModel(StockTransaction)
        private stockTransaction: typeof StockTransaction,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const {
            as_on_date,
            branch_id,
            container_id,
            container_row_id,
            item_id,
            category_id,
        } = previousData.fetchOptions as any;

        const filters: any = {
            as_on_date: as_on_date || new Date(),
            branch_id,
            container_id,
            container_row_id,
            item_id,
            category_id,
        };

        const whereClause = this.buildWhereClause(filters);

        const sql = `
            WITH StockMovements AS (
                SELECT 
                    i.id as item_id,
                    i.name as item_name,
                    i.code as item_code,
                    c.id as category_id,
                    c.name as category_name,
                    st.to_branch_id as branch_id,
                    st.to_container_id as container_id,
                    st.to_container_row_id as container_row_id,
                    SUM(CASE WHEN tt.id = 1 THEN st.qty ELSE 0 END) as opening_qty,
                    SUM(CASE WHEN tt.id = 2 THEN st.qty ELSE 0 END) as purchase_qty,
                    SUM(CASE WHEN tt.id = 3 THEN st.qty ELSE 0 END) as purchase_return_qty,
                    SUM(CASE WHEN tt.id = 4 THEN st.qty ELSE 0 END) as internal_move_qty,
                    SUM(CASE WHEN tt.id = 5 THEN st.qty ELSE 0 END) as branch_transfer_qty,
                    SUM(CASE WHEN tt.id = 6 THEN st.qty ELSE 0 END) as issue_qty,
                    SUM(CASE WHEN tt.id = 7 THEN st.qty ELSE 0 END) as consume_qty,
                    SUM(CASE WHEN tt.id = 8 THEN st.qty ELSE 0 END) as submit_qty,
                    SUM(CASE WHEN tt.id = 9 THEN st.qty ELSE 0 END) as used_submit_qty,
                    SUM(CASE WHEN tt.id = 10 THEN st.qty ELSE 0 END) as dead_qty,
                    SUM(CASE WHEN tt.id = 11 THEN st.qty ELSE 0 END) as adjustment_qty
                FROM stocknew_items i
                LEFT JOIN stocknew_category c ON i.category_id = c.id
                LEFT JOIN stocknew_transactions st ON st.item_id = i.id
                LEFT JOIN stocknew_transactiontemplate tt 
                    ON st.transaction_template_type_id = tt.id
                WHERE st.created_at <= :as_on_date
                ${whereClause}
                GROUP BY 
                    i.id, 
                    i.name, 
                    i.code, 
                    c.id, 
                    c.name,
                    st.to_branch_id,
                    st.to_container_id,
                    st.to_container_row_id
            )
            SELECT 
                item_id,
                item_name,
                item_code,
                category_id,
                category_name,
                branch_id,
                container_id,
                container_row_id,
                SUM(opening_qty) as opening_balance,
                SUM(purchase_qty) as total_purchase,
                SUM(purchase_return_qty) as total_purchase_return,
                SUM(internal_move_qty) as total_internal_move,
                SUM(branch_transfer_qty) as total_branch_transfer,
                SUM(issue_qty) as total_issue,
                SUM(consume_qty) as total_consume,
                SUM(submit_qty) as total_submit,
                SUM(used_submit_qty) as total_used_submit,
                SUM(dead_qty) as total_dead,
                SUM(adjustment_qty) as total_adjustment,
                SUM(
                    opening_qty + purchase_qty - purchase_return_qty +
                    internal_move_qty + branch_transfer_qty - issue_qty -
                    consume_qty + submit_qty + used_submit_qty - dead_qty +
                    adjustment_qty
                ) as available_stock
            FROM StockMovements
            GROUP BY 
                item_id, 
                item_name,
                item_code,
                category_id,
                category_name,
                branch_id,
                container_id,
                container_row_idStockMovements
            HAVING available_stock != 0
            ORDER BY item_name
        `;

        const results = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
            replacements: filters,
        });

        return {
            count: results.length,
            rows: results,
        };
    }

    private buildWhereClause(filters: any): string {
        const conditions = [];

        if (filters.branch_id) {
            conditions.push(
                '(st.to_branch_id = :branch_id OR st.from_branch_id = :branch_id)',
            );
        }

        if (filters.container_id) {
            conditions.push(
                '(st.to_container_id = :container_id OR st.from_container_id = :container_id)',
            );
        }

        if (filters.container_row_id) {
            conditions.push(
                '(st.to_container_row_id = :container_row_id OR st.from_container_row_id = :container_row_id)',
            );
        }

        if (filters.item_id) {
            conditions.push('i.id = :item_id');
        }

        if (filters.category_id) {
            conditions.push('i.category_id = :category_id');
        }

        return conditions.length ? 'AND ' + conditions.join(' AND ') : '';
    }
}
