import { Injectable } from '@nestjs/common';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Branch from 'src/models/Branch';

@Injectable()
export class ExecuteSelectedBranchSwappingAllowingHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Branch>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Allow login Hook');

        previousData.modelInstance.allow_login =
            !previousData.modelInstance.allow_login;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
