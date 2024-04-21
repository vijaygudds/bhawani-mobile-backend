import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import DDSScheme from 'src/models/Schemes/DDS/DDSScheme';

@Injectable()
export class ExecuteDDSEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<DDSScheme>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.name = previousData.data.record.name;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
