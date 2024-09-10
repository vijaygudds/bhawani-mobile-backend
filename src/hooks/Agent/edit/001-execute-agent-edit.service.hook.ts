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
        // throw new Error(`Execute`);
        console.log('previousData.modelInstance ', previousData.modelInstance);
        console.log('previousData.data.record ', previousData.data);
        previousData.modelInstance.member_id = previousData.data.member_id;
        previousData.modelInstance.username = previousData.data.username;
        previousData.modelInstance.password = previousData.data.password;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
