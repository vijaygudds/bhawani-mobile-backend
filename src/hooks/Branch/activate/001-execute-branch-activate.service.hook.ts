import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import Branch from 'src/models/Branch';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { SchemeService } from 'src/scheme/scheme.service';

@Injectable()
export class ExecuteBranchActivateHook extends BaseHook {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Branch>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log(
            'previousData.modelInstance.is_active =',
            previousData.modelInstance.is_active,
        );
        previousData.modelInstance.is_active = true;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
