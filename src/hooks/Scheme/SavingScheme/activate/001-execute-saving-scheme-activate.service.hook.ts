import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import SavingScheme from 'src/models/Schemes/Saving/SavingScheme';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { SchemeService } from 'src/scheme/scheme.service';

@Injectable()
export class ExecuteSavingSchemeActivateHook extends BaseHook {
    priority = 1;
    constructor(private readonly schemeService: SchemeService) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<SavingScheme>,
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
