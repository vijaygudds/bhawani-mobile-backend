import { Injectable } from '@nestjs/common';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Branch from 'src/models/Branch';

@Injectable()
export class ExecuteBranchSwappingPerformClosingHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Branch>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Active And Deactivate Hook');

        previousData.modelInstance.PerformClosings =
            !previousData.modelInstance.PerformClosings;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
