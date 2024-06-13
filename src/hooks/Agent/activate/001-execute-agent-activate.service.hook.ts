import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import Agent from 'src/models/Agent';

@Injectable()
export class ExecuteAgentActivateHook implements HookInterface {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Agent>,
        originalData: ActionExecuteParams<Agent>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.ActiveStatus = true;
        return await previousData.modelInstance.save();
    }
}
