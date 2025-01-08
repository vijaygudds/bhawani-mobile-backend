import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import NocLog from 'src/models/NocLog';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteNOCReturnReceiveHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<NocLog>,
        transaction: any,
    ): Promise<any> {
        console.log('Return Receive NOc', previousData);
        // throw new Error('Return Receive NOc');
        previousData.modelInstance.is_return_received = true;
        previousData.modelInstance.return_received_narration =
            previousData.data.return_received_narration;
        previousData.modelInstance.return_received_by_id = previousData.user.id;
        previousData.modelInstance.return_received_at =
            previousData.data.return_received_at;

        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
