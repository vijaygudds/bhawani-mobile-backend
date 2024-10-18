import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Staff from 'src/models/Staff';
import { ActionExecuteParams } from 'src/qnatk/src';
import Items from 'src/models/Stock/Items';

@Injectable()
export class ExecuteStaffDeactivateHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Items>,
        transaction: any,
    ): Promise<any> {
        previousData.modelInstance.is_active = false;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
