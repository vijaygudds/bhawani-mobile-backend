import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import Staff from 'src/models/Staff';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteStaffActivateHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Staff>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log(
            'previousData.modelInstance.is_active =',
            previousData.modelInstance.is_active,
        );
        previousData.modelInstance.is_active = true;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
