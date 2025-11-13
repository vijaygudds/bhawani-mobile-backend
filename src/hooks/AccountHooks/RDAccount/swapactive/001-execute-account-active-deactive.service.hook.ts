import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteRDAccountActivateOrDeactivateHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Active And Deactivate Hook', previousData);
        // throw new Error('trans');
        previousData.modelInstance.ActiveStatus =
            !previousData.modelInstance.ActiveStatus;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
