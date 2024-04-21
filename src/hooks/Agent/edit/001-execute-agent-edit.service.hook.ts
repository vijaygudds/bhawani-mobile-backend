import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Agent from 'src/models/Agent';

@Injectable()
export class ExecuteAgentEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Agent>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        throw new Error(`Execute`);
        previousData.modelInstance.member_id =
            previousData.data.record.member_id;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
