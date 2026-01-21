import { Injectable } from '@nestjs/common';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Employee from 'src/models/Employee';

@Injectable()
export class ExecuteEmployeeRegularOrBlackListHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Employee>,
        transaction: Transaction,
    ): Promise<any> {
        console.log(
            'Employee Black Listed Hook',
            previousData.modelInstance.employee_status,
        );

        let updateStatus = previousData.modelInstance.employee_status;

        // Status ko swap karo
        if (updateStatus === 'REGULAR') {
            updateStatus = 'BlackList';
        } else if (updateStatus === 'BlackList') {
            updateStatus = 'REGULAR';
        }

        // Updated status ko set karo
        previousData.modelInstance.employee_status = updateStatus;

        // Database mein save karo
        // await previousData.modelInstance.save({ transaction });

        console.log('Status updated to:', updateStatus);
        // throw new Error('Invalid');
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
