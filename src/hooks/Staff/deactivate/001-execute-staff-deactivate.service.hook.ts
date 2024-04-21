import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Staff from 'src/models/Staff';

@Injectable()
export class ExecuteStaffDeactivateHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Staff>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.is_active = false;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
