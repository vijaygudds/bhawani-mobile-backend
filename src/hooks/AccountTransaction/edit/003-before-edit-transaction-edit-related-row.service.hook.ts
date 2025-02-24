import { Injectable } from '@nestjs/common';
import {
    BeforeHookParams,
    BeforeHookParamsWithFiles,
} from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';

@Injectable()
export class RemoveRelatedTransactionRowsOfBeforeTransactionRemove extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<any>> {
        console.log(
            'before transaction Edit  related transaction Rows',
            previousData.data,
        );
        let deletedRowsData = previousData.data.deletedRowsData;
        // console.log('deletedRowsData', deletedRowsData);
        // throw new Error('testing transaction');
        if (typeof deletedRowsData === 'string') {
            deletedRowsData = JSON.parse(deletedRowsData);
        }

        if (deletedRowsData && deletedRowsData.length > 0) {
            for (const relatedRowTrn of deletedRowsData) {
                // console.log('relatedRowTrn.transaction_id ', relatedRowTrn);
                const trRows = await this.rowModel.findAll({
                    where: { transaction_id: relatedRowTrn.transaction_id },
                    transaction,
                });
                for (const trRow of trRows) {
                    trRow.Narration = previousData.data.narration;
                    trRow.transaction_reference_type =
                        previousData.data.transaction_reference_type;
                    trRow.transaction_reference =
                        previousData.data.transaction_reference;
                    await trRow.save({ transaction });
                }
            }
        }
        console.log('remove Trasanction Row Hook Working ');
        // throw new Error('before');
        return previousData;
    }
}
