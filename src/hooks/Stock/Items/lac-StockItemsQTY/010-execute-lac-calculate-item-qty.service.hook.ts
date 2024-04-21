import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { ILACExecute } from '../../../../qnatk/src';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import StockTransaction from 'src/models/Stock/StockTransaction';
import TransactionTemplate from 'src/models/Stock/StockTransactionTemplate';
import { Transaction } from 'sequelize';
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
        const limit = previousData.fetchOptions['limit'];
        const offset = previousData.fetchOptions['offset'];
        const sortBy = previousData.fetchOptions['sortBy']; // Column name to sort by
        const sortByDescending = previousData.fetchOptions['sortByDescending']; // Boolean indicating sort direction

        const item_id = previousData.fetchOptions['item_id'];
        const branch_id = previousData.fetchOptions['branch_id'];
        const category_id = previousData.fetchOptions['category_id'];
        const container_id = previousData.fetchOptions['container_id'];
        const container_row_id = previousData.fetchOptions['container_row_id'];
        const is_active = previousData.fetchOptions['is_active'];
        const staff_id = previousData.fetchOptions['staff_id'];
        const dealer_id = previousData.fetchOptions['dealer_id'];
        const agent_id = previousData.fetchOptions['agent_id'];

        // Pseudocode for generating dynamic pivot table SQL in a NestJS service
        const addExpressions: string[] = [];
        const subExpressions: string[] = [];
        const ColumnNames: string[] = [];
        // Generate SQL expressions for total_in and total_out

        // Retrieve transaction templates
        const transactionTemplates: TransactionTemplate[] =
            await this.stockTransactionTemplate.findAll();

        // const totalInExpressions =
        //     'SUM(IF(tt.add_qty_to = 1, st.qty, 0)) AS total_in';
        // const totalOutExpressions =
        //     'SUM(IF(tt.subtract_qty_from = 1, st.qty, 0)) AS total_out';
        const totalInExpressions = `
    SUM(
        IF(
            tt.add_qty_to = 1 ${
                branch_id ? `AND st.to_branch_id = '${branch_id}'` : ''
            } ${
                container_id ? `AND st.to_container_id = '${container_id}'` : ''
            } ${
                container_row_id
                    ? `AND st.to_container_row_id = '${container_row_id}'`
                    : ''
            } ${staff_id ? `AND st.to_staff_id = '${staff_id}'` : ''} ${
                agent_id ? `AND st.to_agent_id = '${agent_id}'` : ''
            } ${
                dealer_id ? `AND st.to_dealer_id = '${dealer_id}'` : ''
            }, st.qty, 0)
        ) AS total_in`;

        const totalOutExpressions = `
    SUM(
        IF(
            tt.subtract_qty_from = 1 ${
                branch_id ? `AND st.from_branch_id = '${branch_id}'` : ''
            } ${
                container_id
                    ? `AND st.from_container_id = '${container_id}'`
                    : ''
            } ${
                container_row_id
                    ? `AND st.from_container_row_id = '${container_row_id}'`
                    : ''
            } ${staff_id ? `AND st.from_staff_id = '${staff_id}'` : ''} ${
                agent_id ? `AND st.from_agent_id = '${agent_id}'` : ''
            } ${
                dealer_id ? `AND st.from_dealer_id = '${dealer_id}'` : ''
            }, st.qty, 0)
        ) AS total_out`;

        transactionTemplates.forEach((trt) => {
            if (trt.add_qty_to) {
                // const expName = `add_${trt.name
                //     .toLowerCase()
                //     .replace(/ /g, '_')}`;
                // addExpressions.push(
                //     `SUM(IF(tt.name = '${trt.name}' AND tt.to_branch_id = '${branch_id}' , st.qty, 0)) AS ${expName}`,
                // );
                // ColumnNames.push(expName);
                // Generate SQL expressions for total_in and total_out
                const expName = `add_${trt.name
                    .toLowerCase()
                    .replace(/ /g, '_')}`;
                let expression = `SUM(IF(tt.name = '${trt.name}'`;

                // Add branch_id condition if it exists
                if (branch_id) {
                    expression += ` AND st.to_branch_id = '${branch_id}'`;
                }
                if (container_id)
                    expression += ` AND st.to_container_id = ${container_id}`;
                if (container_row_id)
                    expression += ` AND st.to_container_row_id = ${container_row_id}`;
                if (staff_id) expression += ` AND st.to_staff_id = ${staff_id}`;
                if (dealer_id)
                    expression += ` AND st.to_dealer_id = ${dealer_id}`;
                if (agent_id) expression += ` AND st.to_agent_id = ${agent_id}`;
                // expression += ` AND st.transaction_template_type_id = ${trt.id}`;
                expression += `, st.qty, 0)) AS ${expName}`;
                addExpressions.push(expression);
                ColumnNames.push(expName);
            }
            if (trt.subtract_qty_from) {
                // const expName = `sub_${trt.name
                //     .toLowerCase()
                //     .replace(/ /g, '_')}`;
                // subExpressions.push(
                //     `SUM(IF(tt.name = '${trt.name}', st.qty, 0)) AS ${expName}`,
                // );
                // ColumnNames.push(expName);
                const expName = `sub_${trt.name
                    .toLowerCase()
                    .replace(/ /g, '_')}`;
                let expression = `SUM(IF(tt.name = '${trt.name}'`;

                // Add branch_id condition if it exists
                if (branch_id) {
                    expression += ` AND st.from_branch_id = '${branch_id}'`;
                }
                if (container_id)
                    expression += ` AND st.from_container_id = ${container_id}`;
                if (container_row_id)
                    expression += ` AND st.from_container_row_id = ${container_row_id}`;
                if (staff_id)
                    expression += ` AND st.from_staff_id = ${staff_id}`;
                if (dealer_id)
                    expression += ` AND st.from_dealer_id = ${dealer_id}`;
                if (agent_id)
                    expression += ` AND st.from_agent_id = ${agent_id}`;

                // expression += ` AND st.transaction_template_type_id = ${trt.id}`;
                expression += `, st.qty, 0)) AS ${expName}`;

                subExpressions.push(expression);
                ColumnNames.push(expName);
            }
            // dynamicSql += ` AND st.transaction_template_type_id = ${trt.id}`;
        });

        const caseStatements = [
            ...addExpressions,
            ...subExpressions,
            totalInExpressions,
            totalOutExpressions,
        ].join(', ');

        let dynamicSql = `
                SELECT 
                    DATE(st.created_at) AS transaction_date,
                    ${caseStatements},
                    item.name ,
                    item.code ,
                    item.is_active,
                    item.category_id,
                    item.description,
                    item.is_fixed_asset,
                    category.name AS category_name
                FROM 
                    stocknew_transactions st
                JOIN 
                    stocknew_transactiontemplate tt ON st.transaction_template_type_id = tt.id
                LEFT JOIN 
                    stocknew_items item ON st.item_id = item.id
                    LEFT JOIN 
                    stocknew_category category ON item.category_id = category.id    
                WHERE 1=1`;

        // Add filters based on the provided conditions
        // if (branch_id) dynamicSql += ` AND st.to_branch_id = ${branch_id}`;
        if (is_active) dynamicSql += ` AND item.is_active = ${is_active}`;
        if (category_id) dynamicSql += ` AND st.category_id = ${category_id}`;
        if (item_id) dynamicSql += ` AND st.item_id = ${item_id}`;

        dynamicSql += `
                        GROUP BY 
                            item.id
                        -- ORDER BY 
                        --    DATE(st.created_at);
        `;

        // if (sortBy) {
        //     dynamicSql += ` ORDER BY st.${sortBy} ${
        //         sortByDescending ? 'DESC' : 'ASC'
        //     }`;
        // } else {
        //     // Default sort by item.id if no sortBy provided
        //     dynamicSql += ` ORDER BY item.id ${
        //         sortByDescending ? 'DESC' : 'ASC'
        //     }`;
        // }
        //
        // if (!isNaN(limit) && limit > 0) {
        //     dynamicSql += ` LIMIT ${limit}`;
        // }

        // Ensure offset is a non-negative number
        // if (!isNaN(offset) && offset >= 0) {
        //     dynamicSql += ` OFFSET ${offset}`;
        // }

        // Execute the dynamically constructed query
        const report = await this.sequelize.query(dynamicSql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: report.length,
            rows: report,
            ColumnNames,
            totalInExpressions,
            totalOutExpressions,
        };
    }
}
