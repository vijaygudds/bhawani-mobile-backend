import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeHookParams,
} from '../../../qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';
import { TRA_INVOICE_CANCEL } from 'src/dto/constants';
import { GSTInward } from 'src/models/GSTInward';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { Op } from 'sequelize';

@Injectable()
export class UpdateInvoicesNoOnSaleRelatedTransaction extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(GSTInward)
        private gstModel: typeof GSTInward,
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<any>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteParams<any>> {
        // console.log('Update  INovice ', previousData.data);
        // Initialize invoice_no with the value from previousData.data.invoiceNo
        const { invoiceNo, invoiceData } = previousData.data;
        if (!invoiceNo) {
            throw new ValidationException({
                invoice_No: ['Please enter an invoice number'],
            });
        }

        try {
            let currentInvoiceNo = invoiceNo;

            for (const invoiceEntry of invoiceData) {
                await this.updateTransactionAndGST(
                    invoiceEntry.id,
                    currentInvoiceNo,
                    transaction,
                );
                currentInvoiceNo++;
            }

            return previousData;
        } catch (error) {
            throw new ValidationException({
                general: [`Failed to update invoices: ${error.message}`],
            });
        }
    }

    private async updateTransactionAndGST(
        transactionId: number,
        invoiceNo: number,
        transaction: Transaction,
    ): Promise<void> {
        const transactionRecord = await this.transactionModel.findOne({
            where: {
                id: transactionId,
                invoice_no: { [Op.gte]: invoiceNo },
            },
            transaction,
        });

        if (transactionRecord) {
            // throw new Error(`Transaction with ID ${transactionId} not found`);

            // Update transaction invoice number
            await transactionRecord.update(
                { invoice_no: invoiceNo },
                { transaction },
            );

            // Update corresponding GST entry if it exists
            const gstEntry = await this.gstModel.findOne({
                where: { transaction_id: transactionId },
                transaction,
            });

            if (gstEntry) {
                await gstEntry.update(
                    { invoice_no: invoiceNo },
                    { transaction },
                );
            }
        }
    }
}
