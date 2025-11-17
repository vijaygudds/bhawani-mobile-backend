import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import NocLog from 'src/models/NocLog';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteNOCHoldHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<NocLog>,
        transaction: any,
    ): Promise<any> {
        console.log('Hold NOc', previousData);

        previousData.modelInstance.noc_hold_due_to =
            previousData.data.noc_hold_due_to;
        previousData.modelInstance.is_noc_hold = true;
        previousData.modelInstance.to_branch_id =
            previousData.data.to_branch_id;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
