import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import RDScheme from 'src/models/Schemes/RD/RDScheme';

@Injectable()
export class ExecuteRDEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<RDScheme>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        throw new Error('Not implemented');
        previousData.modelInstance.name = previousData.data.record.name;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
