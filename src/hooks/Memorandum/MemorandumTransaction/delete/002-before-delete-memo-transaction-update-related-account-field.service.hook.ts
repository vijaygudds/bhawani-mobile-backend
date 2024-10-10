import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import Account from 'src/models/Account';

@Injectable()
export class BeforeRemoveMemorandumTransactionUpdateRelatedAccountFieldType extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(MemorandumTransactionRow)
        private rowModel: typeof MemorandumTransactionRow,
        @InjectModel(Account)
        private relatedModel: typeof Account,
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

        // throw new Error('Charges Apply');
        const newOldRelatedTrantype = {
            godowncharge_debited: 'godowncharge_debited',
            legal_notice_sent_for_bike_auction:
                'legal_notice_sent_for_bike_auction',
            final_recovery_notice_sent: 'final_recovery_notice_sent',
            cheque_returned: 'cheque_returned',
            notice_sent_after_cheque_returned:
                'notice_sent_after_cheque_returned',
            society_notice_sent: 'society_notice_sent',
            noc_handling_charge_received: 'noc_handling_charge_received',
            legal_notice_sent: 'legal_notice_sent',
            visit_charge: 'visit_done',
            legal_expenses_received: 'in_legal',
        };
        const memorandumType = previousData.data.memorandum_type;
        const relatedTransactionType = newOldRelatedTrantype[memorandumType];

        // Filter memoTR for rows where amountDr > 0
        const relevantRows = previousData.data.memoTR.filter(
            (row) => parseFloat(row.amountDr) > 0,
        );
        const account = await this.relatedModel.findOne({
            where: {
                id: relevantRows[0].account_id, // Access account_id from the first relevant row
            },
            transaction,
        });

        if (account) {
            account[`is_${relatedTransactionType}`] = false;
            account[`${relatedTransactionType}_on`] = null;
            await account.save({ transaction });
        }
        console.log('memorandumType ', memorandumType);
        console.log('relatedTransactionType ', relatedTransactionType);
        console.log('relevantRows ', relevantRows);
        // throw new Error('vdfl;fk;;l');
        // throw new Error('before');
        return previousData;
    }
}
