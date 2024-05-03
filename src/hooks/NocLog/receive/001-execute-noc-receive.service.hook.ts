import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import NocLog from 'src/models/NocLog';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteNOCReceivedHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<NocLog>,
        transaction: any,
    ): Promise<any> {
        console.log('Received NOc', previousData);

        previousData.modelInstance.received_narration =
            previousData.data.received_narration;
        previousData.modelInstance.received_at =
            previousData.user.workingDate.toString();
        previousData.modelInstance.received_by_id = previousData.user.id;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
