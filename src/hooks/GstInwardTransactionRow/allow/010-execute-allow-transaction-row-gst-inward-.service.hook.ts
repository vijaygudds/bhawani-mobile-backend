import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Agent from 'src/models/Agent';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { Op } from 'sequelize';
import { GSTInward } from 'src/models/GSTInward';
import GstInwardTransactionRow from 'src/models/GstInwardTransactionRow';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class ExecuteAllowGstInwardForTransactionRow extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(GSTInward)
        private gstInwardTransaction: typeof GSTInward,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<
            GstInwardTransactionRow,
            any,
            UserDTO
        >,
        transaction: any,
    ): Promise<any> {
        console.log('data for allow execute', previousData.data);

        let cgst = 0;
        let sgst = 0;
        let igst = 0;
        let total_gst = 0;
        let total_amount = 0;
        let taxableAmount = 0;
        let without_tax_amount = 0;

        const trans_model = await this.transactionModel.findOne({
            where: {
                id: previousData.data.transaction_id,
            },
            transaction,
        });

        const taxable_amount = await this.rowModel.findOne({
            where: {
                transaction_id: previousData.data.transaction_id,
                scheme_id: 23,
            },
            transaction,
        });
        const supplier_account = await this.accountModel.findOne({
            where: { id: taxable_amount.account_id },
            transaction,
        });
        const supplier_id = supplier_account.related_type_id;

        const trRows = await this.rowModel.findAll({
            where: {
                transaction_id: previousData.data.transaction_id,
                scheme_id: { [Op.ne]: 23 },
            },
            transaction,
        });

        console.log('tr_model.invoice_no', trans_model.invoice_no);
        console.log('taxable_amount.amountCr', taxable_amount.amountCr);
        console.log('taxable_amount.account_id', taxable_amount.account_id);
        console.log(
            'taxable_amount.transaction_id',
            taxable_amount.transaction_id,
        );
        console.log('taxable_amount.transaction_row_id', taxable_amount.id);

        for (const tr of trRows) {
            const account = await this.accountModel.findOne({
                where: { id: tr.account_id },
                transaction,
            });

            if (account) {
                console.log(
                    `Account ID: ${tr.account_id}, Account Number: ${account.AccountNumber}`,
                );

                if (account.AccountNumber.includes('CGST')) {
                    console.log(`CGST Account found: ${account.AccountNumber}`);
                    cgst += tr.amountCr || tr.amountDr;
                } else if (account.AccountNumber.includes('SGST')) {
                    console.log(`SGST Account found: ${account.AccountNumber}`);
                    sgst += tr.amountCr || tr.amountDr;
                } else if (account.AccountNumber.includes('IGST')) {
                    console.log(`IGST Account found: ${account.AccountNumber}`);
                    igst += tr.amountCr || tr.amountDr;
                } else {
                    console.log(`Head Account found: ${account.AccountNumber}`);
                    without_tax_amount += tr.amountCr || tr.amountDr;
                }
            }
        }

        total_gst = cgst + sgst + igst;
        total_amount = without_tax_amount + total_gst;

        console.log('taxable Amount:', taxable_amount.amountCr);
        console.log('CGST:', cgst);
        console.log('SGST:', sgst);
        console.log('IGST:', igst);
        console.log('Total GST:', total_gst);
        console.log('Total Amount:', total_amount);
        await this.gstInwardTransaction.create(
            {
                transaction_type_id: trans_model.transaction_type_id,
                transaction_id: taxable_amount.transaction_id,
                transaction_row_id: taxable_amount.id,
                account_id: taxable_amount.account_id,
                supplier_id: supplier_id, // Assuming the supplier_id is the same as the taxable_amount's account_id
                taxable_amount: without_tax_amount,
                total_amount: total_amount,
                cgst: cgst,
                sgst: sgst,
                igst: igst,
                total_gst,
                transaction_created_at: trans_model.created_at,
                branch_id: taxable_amount.branch_id,
                invoice_no: trans_model.invoice_no,
                status: 'Purchase',
                allow_date: previousData.user.workingDate.toString(false),
            },
            { transaction },
        );
        // Instead of throwing an error, you might want to return the processed data
        return {
            ...previousData,
            // taxable_amount.amountCr,
            cgst,
            sgst,
            igst,
            total_gst,
            total_amount,
            supplier_id: taxable_amount.account_id, // Assuming the supplier_id is the same as the taxable_amount's account_id
        };
    }
}
