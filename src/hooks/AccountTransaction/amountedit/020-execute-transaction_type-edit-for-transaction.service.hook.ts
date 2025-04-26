import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Agent from 'src/models/Agent';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRequest } from 'src/models/AccountTransactionRequest';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';

@Injectable()
export class ExecuteAmountEditUpdateTransactionTypeInTransactions extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        // @InjectModel(AccountTransactionRow)
        // private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<AccountTransactionRow>,
        transaction: any,
    ): Promise<any> {
        console.log('data for execute edit', previousData.data);
        // const updateTransactionRows = previousData.data.transactionRows;
        const trnModel = await this.transactionModel.findOne({
            where: { id: previousData.data.id },
            transaction,
        });
        if (trnModel) {
            trnModel.transaction_type_id =
                previousData.data.transaction_type_id;
            await trnModel.save({ transaction });
        }
        // if (updateTransactionRows && updateTransactionRows.length > 0) {
        //     for (const relatedRowTrn of updateTransactionRows) {
        //         console.log('relatedRowTrn', relatedRowTrn);
        //         const trRows = await this.rowModel.findOne({
        //             where: { id: relatedRowTrn.id },
        //             transaction,
        //         });
        //         // console.log('trRows', trRows);
        //         if (trRows) {
        //             trRows.amountCr = relatedRowTrn.amountCr;
        //             trRows.amountDr = relatedRowTrn.amountDr;
        //             trRows.transaction_type_id =
        //                 previousData.data.transaction_type_id;
        //             await trRows.save({ transaction });
        //         }
        //         console.log(
        //             'relatedRowTrn.transaction_type_id',
        //             previousData.data.transaction_type_id,
        //         );
        //         // for (const trRow of trRows) {
        //         // rel.Narration = previousData.data.narration;
        //         // trRow.transaction_reference_type =
        //         //     previousData.data.transaction_reference_type;
        //         // trRow.transaction_reference =
        //         //     previousData.data.transaction_reference;
        //         // await relatedRowTrn.save({ transaction });
        //         // }
        //         console.log('related rows loop', relatedRowTrn.id);
        //     }
        // }
        // throw new Error(`Execute Transaction Edit`);

        return previousData;
    }
}
