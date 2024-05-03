import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import NocLog from 'src/models/NocLog';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteNOCReturnHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<NocLog>,
        transaction: any,
    ): Promise<any> {
        console.log('Return NOc', previousData);

        previousData.modelInstance.return_at =
            previousData.user.workingDate.toString();
        previousData.modelInstance.is_return = true;
        previousData.modelInstance.return_narration =
            previousData.data.return_narration;
        previousData.modelInstance.return_by_id = previousData.user.id;

        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
