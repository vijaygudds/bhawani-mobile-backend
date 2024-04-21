import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import CurrentScheme from 'src/models/Schemes/Current/CurrentScheme';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { SchemeService } from 'src/scheme/scheme.service';

@Injectable()
export class ExecuteCurrentSchemeActivateHook extends BaseHook {
    priority = 1;
    constructor(private readonly schemeService: SchemeService) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<CurrentScheme>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log(
            'previousData.modelInstance.is_active =',
            previousData.modelInstance.ActiveStatus,
        );
        await this.schemeService.activated(
            previousData.modelInstance,
            transaction,
        );
        return previousData;
    }
}
