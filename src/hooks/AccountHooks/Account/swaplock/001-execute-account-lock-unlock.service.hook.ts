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
        console.log('Mark  Allow Login or NOt', previousData.data);
        // throw new Error('Mark Allow Login or NOt');

        previousData.modelInstance.LockingStatus =
            !previousData.modelInstance.LockingStatus;

        previousData.modelInstance.locking_type =
            previousData.data.locking_type;
        previousData.modelInstance.lock_status_changed_reason =
            previousData.data.comment;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
