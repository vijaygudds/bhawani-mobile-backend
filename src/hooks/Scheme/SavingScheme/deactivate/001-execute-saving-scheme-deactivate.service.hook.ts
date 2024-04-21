import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import SavingScheme from 'src/models/Schemes/Saving/SavingScheme';
import { SchemeService } from 'src/scheme/scheme.service';

@Injectable()
export class ExecuteSavingSchemeDeactivateHook extends BaseHook {
    priority = 1;
    constructor(private readonly schemeService: SchemeService) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<SavingScheme>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        await this.schemeService.deactivated(
            previousData.modelInstance,
            transaction,
        );
        return previousData;
    }
}
