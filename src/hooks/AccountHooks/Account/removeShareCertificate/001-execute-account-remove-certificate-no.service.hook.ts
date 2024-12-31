import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteAccountRemoveShareCertificateNumberHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Remove Share Certificate Number');

        previousData.modelInstance.shareCertificateNo = null;
        // throw new Error('Invalid');
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
