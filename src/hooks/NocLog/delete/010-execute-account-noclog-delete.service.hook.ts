import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeleteNOCRelatedAccountHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<any>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('delete previous', previousData.modelInstance);
        // throw new Error('delete');
        await previousData.modelInstance.destroy({
            transaction,
        });
        return previousData;
    }
}
