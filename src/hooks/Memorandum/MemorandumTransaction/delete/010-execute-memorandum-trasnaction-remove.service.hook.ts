import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class MemorandumTransactionRemoveCheckData extends BaseHook {
    priority = 1;

    constructor() {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<MemorandumTransaction>,
        transaction: Transaction,
    ): Promise<any> {
        console.log(
            'execute Memorandum transaction remove',
            previousData.modelInstance,
        );
        // throw new Error('estimate');
        await previousData.modelInstance.destroy({ transaction });
        return previousData;
    }
}
