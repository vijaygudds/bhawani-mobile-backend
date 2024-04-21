import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import Account from 'src/models/Account';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteMISAccountMatureorUnMatureHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: any,
    ): Promise<any> {
        console.log('MaturedStatus And UnMaturedStatus Hook');
        console.log(
            'MaturedStatus And UnMaturedStatus',
            previousData.modelInstance.MaturedStatus,
        );

        previousData.modelInstance.MaturedStatus =
            !previousData.modelInstance.MaturedStatus;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
