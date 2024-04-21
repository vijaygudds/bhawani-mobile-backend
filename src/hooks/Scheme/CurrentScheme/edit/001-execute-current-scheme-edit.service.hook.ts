import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import CurrentScheme from 'src/models/Schemes/Current/CurrentScheme';

@Injectable()
export class ExecuteCurrentSchemeEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<CurrentScheme>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.name = previousData.data.record.name;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
