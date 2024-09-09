import { Injectable } from '@nestjs/common';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Staff from 'src/models/Staff';

@Injectable()
export class ExecuteStaffEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Staff>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('Executing ', previousData.data);
        previousData.modelInstance.name = previousData.data.name;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
