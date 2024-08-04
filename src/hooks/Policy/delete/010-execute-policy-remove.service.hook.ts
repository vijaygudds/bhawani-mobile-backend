import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import Policy from 'src/models/Policy';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeletePolicyRelatedEntityHook extends BaseHook {
    priority = 1;

    constructor() {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Policy>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        await previousData.modelInstance.destroy({
            transaction,
        });
        return previousData;
    }
}
