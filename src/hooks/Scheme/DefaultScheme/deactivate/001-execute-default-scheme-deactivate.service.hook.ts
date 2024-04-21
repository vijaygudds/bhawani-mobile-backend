import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import { SchemeService } from 'src/scheme/scheme.service';
import DefaultScheme from 'src/models/Schemes/Default/DefaultScheme';

@Injectable()
export class ExecuteCurrentSchemeDeactivateHook extends BaseHook {
    priority = 1;
    constructor(private readonly schemeService: SchemeService) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<DefaultScheme>,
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
