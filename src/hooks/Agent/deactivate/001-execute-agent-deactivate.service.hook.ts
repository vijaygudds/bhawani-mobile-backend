import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import Agent from 'src/models/Agent';

@Injectable()
export class ExecuteMemberDeactivateHook implements HookInterface {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Agent>,
        originalData: ActionExecuteParams<Agent>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.ActiveStatus = false;
        return await previousData.modelInstance.save();
    }
}
