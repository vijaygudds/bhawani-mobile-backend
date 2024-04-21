import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Staff from 'src/models/Staff';
import { ActionExecuteParams } from 'src/qnatk/src';
import CurrentScheme from 'src/models/Schemes/Current/CurrentScheme';
import { SchemeService } from 'src/scheme/scheme.service';

@Injectable()
export class ExecuteCurrentSchemeDeactivateHook extends BaseHook {
    priority = 1;
    constructor(private readonly schemeService: SchemeService) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<CurrentScheme>,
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
