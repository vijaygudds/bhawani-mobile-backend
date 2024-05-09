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
export class ExecuteRejectTransaction extends BaseHook {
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
        console.log('data for execute reject', previousData);
        // throw new Error(`Execute Transaction Reject`);
        const rejectTransactionRequest =
            await this.transactionRequestModel.findOne({
                where: {
                    id: previousData.data.id,
                },
                transaction,
            });

        if (rejectTransactionRequest) {
            rejectTransactionRequest.status = 'Reject';
            rejectTransactionRequest.executed_by_id = previousData.user.id;
            await rejectTransactionRequest.save({ transaction });
        }

        return previousData;
    }
}
