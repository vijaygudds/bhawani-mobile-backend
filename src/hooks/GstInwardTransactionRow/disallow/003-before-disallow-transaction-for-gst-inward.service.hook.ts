import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { GSTInward } from 'src/models/GSTInward';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class BeforeAllowTransactionGstInward extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(GSTInward)
        private gstInwardTransaction: typeof GSTInward,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Allow transaction gst inward', previousData.data);

        const purchaseEntry = await this.gstInwardTransaction.findOne({
            where: {
                transaction_row_id: previousData.data.id,
            },
            transaction,
        });
        // Check if GST inward already exists for the given transaction row ID.
        // If exists, throw an error.
        // else, proceed with the transaction.

        // Implement your logic here to check the existence of GST inward for the given transaction row ID.
        // If the GST inward exists, throw an error using the `throw new Error()` statement.
        // If the GST inward does not exist, proceed with the transaction.

        // Example:
        if (purchaseEntry) {
            throw new ValidationException({
                debit_account: ['this Transaction is Already Disallowed'],
            });
        }

        return previousData;
    }
}
