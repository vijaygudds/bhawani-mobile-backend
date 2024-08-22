import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { Member } from '../../../models/Member';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';

@Injectable()
export class ExecuteEmployeeActivateHook implements HookInterface {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Member>,
        originalData: ActionExecuteParams<Member>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.is_active = true;
        return await previousData.modelInstance.save();
    }
}
