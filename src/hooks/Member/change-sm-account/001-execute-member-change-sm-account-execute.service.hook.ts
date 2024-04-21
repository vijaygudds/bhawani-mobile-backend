import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { Member } from '../../../models/Member';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';

@Injectable()
export class ExecuteMemberBlacklistHook implements HookInterface {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Member>,
        originalData: ActionExecuteParams<Member>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.name =
            previousData.modelInstance.name + ' - changed by hook';

        return await previousData.modelInstance.save();
    }
}
