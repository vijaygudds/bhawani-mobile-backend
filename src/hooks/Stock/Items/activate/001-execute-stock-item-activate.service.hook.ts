import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Items from 'src/models/Stock/Items';
import { ActionExecuteParams } from 'src/qnatk/src';

@Injectable()
export class ExecuteStockItemActivateHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Items>,
        transaction: Transaction,
    ): Promise<any> {
        console.log(
            'previousData.modelInstance.is_active =',
            previousData.modelInstance.is_active,
        );
        previousData.modelInstance.is_active = true;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
