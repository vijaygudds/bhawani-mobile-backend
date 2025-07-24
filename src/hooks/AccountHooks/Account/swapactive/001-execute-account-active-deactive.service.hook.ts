import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteAccountActivateOrDeactivateHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        console.log(
            'Active And Deactivate Hook',
            previousData.modelInstance.ActiveStatus,
        );
        // throw new Error('previousData.modelInstance.ActiveStatus');
        previousData.modelInstance.ActiveStatus =
            !previousData.modelInstance.ActiveStatus;
        if (previousData.modelInstance.ActiveStatus === false) {
            console.log('IF  ', previousData.modelInstance.ActiveStatus);
            previousData.modelInstance.inactive_date =
                previousData.user.workingDate;
        } else {
            console.log('Else', previousData.modelInstance.ActiveStatus);
            previousData.modelInstance.inactive_date = null;
        }
        // throw new Error('Invalid');
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
