import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteAccountDirtyMarkOrRemoveHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Dirty Account Hook');

        previousData.modelInstance.is_dirty =
            !previousData.modelInstance.is_dirty;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
