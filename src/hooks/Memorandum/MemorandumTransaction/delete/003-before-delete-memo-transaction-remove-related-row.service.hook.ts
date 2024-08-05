import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';

@Injectable()
export class RemoveRelatedMemorandumTransactionRowsOfBeforeMemorandumTransactionRemove extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(MemorandumTransactionRow)
        private rowModel: typeof MemorandumTransactionRow,
        // @InjectModel(AccountTransactionRow)
        // private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before memorandum transaction remove Remove related transaction Rows',
            previousData.data,
        );
        // throw new Error('vdfl;fk;;l');
        const memoRows = await this.rowModel.findAll({
            where: { memorandum_transaction_id: previousData.data.id },
            transaction,
        });

        if (memoRows.length > 0) {
            for (const row of memoRows) {
                await row.destroy({ transaction });
            }
        }
        console.log('remove Memorandum Transaction Row Hook Working ');
        // throw new Error('before');
        return previousData;
    }
}
