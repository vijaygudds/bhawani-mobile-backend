import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Branch from 'src/models/Branch';

@Injectable()
export class ExecuteBranchDeactivateHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Branch>,
        transaction: any,
    ): Promise<any> {
        previousData.modelInstance.is_active = false;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
