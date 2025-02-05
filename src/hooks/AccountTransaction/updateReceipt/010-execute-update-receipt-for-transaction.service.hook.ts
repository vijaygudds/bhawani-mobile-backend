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
export class ExecuteUpdateReceiptTransactionOnlyHook extends BaseHook {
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
        previousData: ActionExecuteParams<AccountTransaction>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('data for execute edit', previousData.modelInstance);
        // throw new Error(`Execute Transaction Edit`);
        if (previousData.modelInstance.ReceiptPrinted === false) {
            previousData.modelInstance.ReceiptPrinted = true;
            await previousData.modelInstance.save({ transaction });
        }
        return previousData;
    }
}
