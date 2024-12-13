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
        // if (
        //     previousData.modelInstance.account_id !==
        //     previousData.data.account_id
        // ) {
        //     previousData.modelInstance.account_id =
        //         previousData.data.account_id;
        // }
        if (
            previousData.modelInstance.cadre_id !== previousData.data.cadre_id
        ) {
            previousData.modelInstance.cadre_id = previousData.data.cadre_id;
        }
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
