import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import EmployeeLeaveRequest from 'src/models/EmployeeLeaveRequest';

@Injectable()
export class ExecuteEmployeeLeaveRequestRejectedHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<EmployeeLeaveRequest>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Rejected', previousData);
        // throw new Error('trans');
        previousData.modelInstance.status = 'Rejected';
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
