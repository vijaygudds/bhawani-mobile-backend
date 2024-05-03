import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import NocLog from 'src/models/NocLog';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteNOCDispatchHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<NocLog>,
        transaction: any,
    ): Promise<any> {
        console.log('Dispatch NOc', previousData);

        previousData.modelInstance.is_dispatch_to_customer =
            previousData.data.is_dispatch_to_customer;
        previousData.modelInstance.dispatch_narration =
            previousData.data.dispatch_narration;
        previousData.modelInstance.dispatch_at =
            previousData.user.workingDate.toString();
        previousData.modelInstance.dispatch_by_id = previousData.user.id;

        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
