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
        const { branch_id, container_id, container_row_id, item_id } =
            previousData.fetchOptions as any;

        const filters: any = {
            as_on_date: previousData.user.workingDate + '23:59:59',
            branch_id,
            container_id,
            container_row_id,
            item_id,
        };

        const whereClause = this.buildWhereClause(filters);

        const sql = `
        WITH combined_transactions AS (
            -- Incoming transactions (positive quantity)
            SELECT 
                st.item_id,
                st.to_container_id as container_id,
                st.to_container_row_id as container_row_id,
                st.to_branch_id as branch_id,
                CASE 
                    WHEN st.to_branch_id ${
                        branch_id ? '= :branch_id' : 'IS NOT NULL'
                    }
                         AND st.transaction_template_type_id IN (1, 2,4, 5, 8) 
                    THEN st.qty 
                    ELSE 0 
                END as quantity
            FROM stocknew_transactions st
            WHERE 1=1 ${whereClause}
            UNION ALL
            
            -- Outgoing transactions (negative quantity)
            SELECT 
                st.item_id,
                st.from_container_id as container_id,
                st.from_container_row_id as container_row_id,
                st.from_branch_id as branch_id,
                CASE 
                    WHEN st.from_branch_id ${
                        branch_id ? '= :branch_id' : 'IS NOT NULL'
                    }
                         AND st.transaction_template_type_id IN (5, 6,4, 7, 9, 10) 
                    THEN -st.qty 
                    ELSE 0 
                END as quantity
            FROM stocknew_transactions st
            WHERE 1=1 ${whereClause}
                AND st.from_container_id IS NOT NULL
                AND st.from_container_row_id IS NOT NULL
        )
        SELECT 
            i.name as item_name,
            i.code as item_code,
            c.name as category_name,
            b.name as branch_name,
            container.name as container_name,
            cr.name as container_row_name,
            COALESCE(SUM(ct.quantity), 0) as total_quantity
        FROM combined_transactions ct
        INNER JOIN stocknew_items i ON ct.item_id = i.id
        LEFT JOIN stocknew_category c ON i.category_id = c.id
        LEFT JOIN branches b ON ct.branch_id = b.id
        JOIN stocknew_container container ON ct.container_id = container.id
        JOIN stocknew_containerrow cr ON ct.container_row_id = cr.id
        GROUP BY 
            ct.container_id,
            ct.container_row_id,
            ct.branch_id,
            i.name,
            i.code,
            c.name,
            b.name,
            container.name,
            cr.name
        HAVING COALESCE(SUM(ct.quantity), 0) > 0
        ORDER BY 
            b.name,
            container.name,
            cr.name,
            i.name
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
                'AND (st.to_branch_id = :branch_id OR st.from_branch_id = :branch_id)',
            );
        }

        if (filters.item_id) {
            conditions.push('AND st.item_id = :item_id');
        }

        if (filters.container_id) {
            conditions.push(
                'AND (st.to_container_id = :container_id OR st.from_container_id = :container_id)',
            );
        }

        if (filters.container_row_id) {
            conditions.push(
                'AND (st.to_container_row_id = :container_row_id OR st.from_container_row_id = :container_row_id)',
            );
        }

        return conditions.join(' ');
    }
}
