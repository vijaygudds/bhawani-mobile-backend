import { Injectable } from '@nestjs/common';
import { HookNames } from 'src/dto/Hooks';
import Account from 'src/models/Account';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteAccountLockAndUnlockHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: any,
    ): Promise<any> {
        console.log('Lock And Unlock Hook');

        previousData.modelInstance.LockingStatus =
            !previousData.modelInstance.LockingStatus;

        previousData.modelInstance.lock_status_changed_reason =
            previousData.data.comment;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
