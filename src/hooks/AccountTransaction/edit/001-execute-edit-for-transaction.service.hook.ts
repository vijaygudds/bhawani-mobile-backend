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
        console.log('data for execute edit', previousData);
        // throw new Error(`Execute Transaction Edit`);
        const editTransaction = await this.transactionModel.findOne({
            where: {
                id: previousData.data.transaction_id,
                // uuid: previousData.data.uuid,
            },
            transaction,
        });

        if (editTransaction.uuid) {
            console.log('edit transaction UUID');
            // Update AccountTransaction and AccountTransactionRow
            const uuidTransaction = await this.transactionModel.findAll({
                where: { uuid: editTransaction.uuid },
                transaction,
            });
            for (const tr of uuidTransaction) {
                tr.narration = previousData.data.narration;
                await tr.save({ transaction });

                const uuidTransactionRow = await this.rowModel.findAll({
                    where: { transaction_id: tr.id },
                    transaction,
                });
                for (const trRow of uuidTransactionRow) {
                    trRow.Narration = previousData.data.narration;
                    await trRow.save({ transaction });
                }
            }
        } else {
            console.log('edit transaction transaction else');
            // Update AccountTransaction only
            editTransaction.narration = previousData.data.narration;
            await editTransaction.save({ transaction });
            // Update AccountTransactionRow based on transaction_id
            const transactionRow = await this.rowModel.findAll({
                where: { transaction_id: editTransaction.id },
                transaction,
            });
            for (const trRow of transactionRow) {
                trRow.Narration = previousData.data.narration;
                await trRow.save({ transaction });
            }
            console.log('edit transaction transaction else end');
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
