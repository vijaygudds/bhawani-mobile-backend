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
import { MyDate } from 'src/helper/my-date';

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
        const { invoiceNo, fromDate, toDate, invoiceData } = previousData.data;
        if (!invoiceNo) {
            throw new ValidationException({
                invoice_No: ['Please enter an invoice number'],
            });
        }
        // --- VALIDATION LOGIC START ---
        if (!fromDate || !toDate) {
            throw new ValidationException({
                from_date: ['From date and To date are required.'],
            });
        }

        const fromDateString = new MyDate(fromDate);
        const toDateString = new MyDate(toDate);

        // Compare the financial year strings of both dates
        // console.log(
        //     'fromDate.getFinancialYearString() ',
        //     fromDateString.getFinancialYearString(),
        // );
        // console.log(
        //     'toDate.getFinancialYearString() ',
        //     toDateString.getFinancialYearString(),
        // );
        if (
            fromDateString.getFinancialYearString() !==
            toDateString.getFinancialYearString()
        ) {
            throw new ValidationException({
                to_date: [
                    'From date and To date must be in the same financial year.',
                ],
            });
        }
        // --- VALIDATION LOGIC END ---

        // Use the validated dates for your query
        const from_date = fromDateString.toString(); // 'yyyy-MM-dd'
        const to_date = toDateString.toString() + ' 23:59:59'; // 'yyyy-MM-dd 23:59:59'
        try {
            let currentInvoiceNo = invoiceNo;

            for (const invoiceEntry of invoiceData) {
                await this.updateTransactionAndGST(
                    invoiceEntry.id,
                    currentInvoiceNo,
                    from_date,
                    to_date,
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
        from_date: string,
        to_date: string,
        transaction: Transaction,
    ): Promise<void> {
        const transactionRecord = await this.transactionModel.findOne({
            where: {
                id: transactionId,
                // [Op.lt]: from,
                created_at: { [Op.between]: [from_date, to_date] },
                // invoice_no: { [Op.gte]: invoiceNo },
            },
            transaction,
        });

        if (transactionRecord) {
            // throw new Error(`Transaction with ID ${transactionId} not found`);

            // Update transaction invoice number
            await transactionRecord.update(
                { invoice_no: invoiceNo, SaleInvoiceNo: invoiceNo },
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
