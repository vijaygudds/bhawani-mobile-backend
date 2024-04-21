import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Branch from 'src/models/Branch';

@Injectable()
export class ExecuteBranchEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Branch>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.name = previousData.data.record.name;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
