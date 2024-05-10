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
export class ExecuteEditTransactionNarrationOnlyHook extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransactionRequest)
        private transactionRequestModel: typeof AccountTransactionRequest,
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Agent>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('data for execute edit', previousData.data);
        // throw new Error(`Execute Transaction Edit`);
        const deletedRowsData = previousData.data.deletedRowsData;

        if (deletedRowsData && deletedRowsData.length > 0) {
            for (const relatedRowTrn of deletedRowsData) {
                const relatedTransaction = await this.transactionModel.findOne({
                    where: { id: relatedRowTrn.transaction_id },
                    transaction,
                });
                if (relatedTransaction) {
                    relatedTransaction.narration = previousData.data.narration;
                    relatedTransaction.transaction_reference_type =
                        previousData.data.transaction_reference_type;
                    relatedTransaction.transaction_reference =
                        previousData.data.transaction_reference;
                    await relatedTransaction.save({ transaction });
                }
            }
        }
        // throw new Error('estimate');
        const requestType = await this.transactionRequestModel.findOne({
            where: {
                transaction_id: previousData.data.transaction_id,
                status: 'Request',
                request_type: 'Edit',
                // uuid: previousData.data.uuid,
            },
            transaction,
        });
        requestType.status = 'Completed';
        requestType.executed_by_id = previousData.user.id;
        await requestType.save({ transaction });

        return previousData;
    }
}
