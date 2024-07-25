import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Agent from 'src/models/Agent';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRequest } from 'src/models/AccountTransactionRequest';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ExecuteRemoveRequestRelatedTransactionDataHook extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransactionRequest)
        private transactionRequestModel: typeof AccountTransactionRequest,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Agent>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('data for execute request Deleted', previousData);
        // throw new Error(`Execute Transaction Request`);
        const existRequest = await this.transactionRequestModel.findOne({
            where: {
                transaction_id: previousData.data.transaction_id,
                status: 'Request',
            },
            transaction,
        });
        if (existRequest)
            throw new ValidationException({
                comment: [
                    `Cannot Request For Remove this Transaction.`,
                    `Request Already Send  for ${existRequest.request_type}.`,
                ],
            });
        await this.transactionRequestModel.create({
            transaction_id: previousData.data.transaction_id,
            staff_id: previousData.user.id,
            voucher_no: previousData.data.voucher_no,
            status: 'Request',
            reason: previousData.data.comment,
            request_type: 'Remove',
            uuid: previousData.data.uuid,
            related_request: 'Transaction Request',
        });

        return previousData;
    }
}
