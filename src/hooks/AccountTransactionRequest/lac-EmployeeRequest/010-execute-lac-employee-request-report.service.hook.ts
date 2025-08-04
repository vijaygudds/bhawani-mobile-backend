import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ILACExecute } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { InjectModel } from '@nestjs/sequelize';
import { from } from 'rxjs';

@Injectable()
export class LACAgentComparativeAccountWiseReport extends BaseHook {
    constructor(
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private sequelize: Sequelize,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const from_date = previousData.fetchOptions['from_date'];
        const to_date = previousData.fetchOptions['to_date'] + ' 23:59:59';
        const staff_id = previousData.fetchOptions['staff_id'];
        const filter_by = previousData.fetchOptions['filter_by'];
        console.log('employee request', previousData.fetchOptions);

        const conditions = [];

        // if (staff_id) {
        //     conditions.push(`trn_request.staff_id =${staff_id}`);
        // }
        if (staff_id) {
            if (filter_by === 'CreatedBy') {
                conditions.push(`trn_request.staff_id = ${staff_id}`);
            } else if (filter_by === 'ExecutedBy') {
                conditions.push(`trn_request.executed_by_id = ${staff_id}`);
            }
        }
        const requestCondition =
            conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';
        // Always include account_type condition if account_type is provided

        const sql = `
        SELECT 
            staff.name,
            trn_request.staff_id,
            -- trn_request.status,
            -- trn_request.request_type,
            COUNT(DISTINCT CASE WHEN trn_request.request_type = 'Remove' AND trn_request.related_request = 'Transaction Request' THEN trn_request.id ELSE NULL END) AS delete_transaction_count,
            COUNT(DISTINCT CASE WHEN trn_request.request_type = 'Edit' AND trn_request.related_request = 'Transaction Request' THEN trn_request.id ELSE NULL END) AS edit_transaction_count,
            COUNT(DISTINCT CASE WHEN trn_request.request_type = 'Remove' AND trn_request.related_request = 'Simple Request' THEN trn_request.id ELSE NULL END) AS delete_simple_request_count,
            COUNT(DISTINCT CASE WHEN trn_request.request_type = 'Edit' AND trn_request.related_request = 'Simple Request' THEN trn_request.id ELSE NULL END) AS edit_simple_request_count
            
        FROM 
            transaction_request AS trn_request
            LEFT JOIN staffs staff ON staff.id = trn_request.staff_id
        WHERE 
            trn_request.created_at BETWEEN '${from_date}' AND '${to_date}'
            ${requestCondition}
             
        GROUP BY 
            trn_request.staff_id
    `;

        const data = await this.sequelize.query(sql, {
            type: QueryTypes.SELECT,
        });

        return {
            count: data.length,
            rows: data,
            // rows: filteredData,
        };
    }
}
