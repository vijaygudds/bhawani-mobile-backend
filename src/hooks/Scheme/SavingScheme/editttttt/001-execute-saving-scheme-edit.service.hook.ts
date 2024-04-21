import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import SavingScheme from 'src/models/Schemes/Saving/SavingScheme';

@Injectable()
export class ExecuteSavingSchemeEditHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<SavingScheme>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log(
            'previousData.modelInstance====  ',
            previousData.modelInstance,
        );
        console.log('previousData.data====  ', previousData.data);
        // previousData.modelInstance.name = previousData.data.record.name;
        // await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
