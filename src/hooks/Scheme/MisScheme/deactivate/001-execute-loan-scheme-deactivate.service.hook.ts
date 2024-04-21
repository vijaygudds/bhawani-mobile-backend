import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import LoanScheme from 'src/models/Schemes/Loan/LoanScheme';
import { SchemeService } from 'src/scheme/scheme.service';
import MisScheme from 'src/models/Schemes/FixedAndMis/MisScheme';

@Injectable()
export class ExecuteLoanSchemeDeactivateHook extends BaseHook {
    priority = 1;
    constructor(private readonly schemeService: SchemeService) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<MisScheme>,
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
