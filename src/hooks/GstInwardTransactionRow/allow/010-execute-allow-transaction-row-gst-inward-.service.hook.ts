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
import { SPACE } from 'src/dto/constants';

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
        // let taxableAmount = 0;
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
        let taxType = '';
        let taxPercentage = 0;
        const taxGroups = {};

        for (const tr of trRows) {
            const account = await this.accountModel.findOne({
                where: { id: tr.account_id },
                transaction,
            });

            if (account) {
                const accountNumber = account.AccountNumber;
                taxType = this.getTaxType(accountNumber);
                taxPercentage = this.getTaxPercentage(accountNumber);

                if (taxType) {
                    const key = `${taxType}_${taxPercentage}`;
                    if (!taxGroups[key]) {
                        taxGroups[key] = {
                            taxType,
                            taxPercentage,
                            amount: 0,
                        };
                    }
                    taxGroups[key].amount += tr.amountCr || tr.amountDr;
                } else {
                    without_tax_amount += tr.amountCr || tr.amountDr;
                }
            }
        }

        const combinedTaxGroups = {};

        for (const key in taxGroups) {
            const group = taxGroups[key];
            if (group.taxType === 'IGST') {
                combinedTaxGroups[key] = group;
            } else {
                const percentageKey = `GST_${group.taxPercentage}`;
                if (!combinedTaxGroups[percentageKey]) {
                    combinedTaxGroups[percentageKey] = {
                        taxType: 'GST',
                        taxPercentage: group.taxPercentage * 2,
                        cgst: 0,
                        sgst: 0,
                    };
                }
                // console.log('group GST==> ', combinedTaxGroups);
                if (group.taxType === 'CGST') {
                    combinedTaxGroups[percentageKey].cgst = group.amount;
                } else if (group.taxType === 'SGST') {
                    combinedTaxGroups[percentageKey].sgst = group.amount;
                }
            }
        }
        console.log('group ==> ', combinedTaxGroups);
        for (const key in combinedTaxGroups) {
            const group = combinedTaxGroups[key];
            if (group.taxType === 'IGST') {
                await this.createGstInwardEntry(
                    trans_model,
                    taxable_amount,
                    supplier_id,
                    without_tax_amount,
                    group.taxType + SPACE + group.taxPercentage + SPACE + '%',
                    0,
                    0,
                    group.amount,
                    group.amount,
                    without_tax_amount + group.amount,
                    previousData,
                    transaction,
                );
            } else if (group.taxType === 'GST') {
                const totalGst = group.cgst + group.sgst;
                await this.createGstInwardEntry(
                    trans_model,
                    taxable_amount,
                    supplier_id,
                    without_tax_amount,
                    group.taxType + SPACE + group.taxPercentage + SPACE + '%',
                    group.cgst,
                    group.sgst,
                    0,
                    totalGst,
                    without_tax_amount + totalGst,
                    previousData,
                    transaction,
                );
            }
        }

        // Calculate total GST and total amount
        // let total_gst = 0;
        // let total_amount = without_tax_amount;

        // for (const group of Object.values(combinedTaxGroups)) {
        //     if (group.taxType === 'IGST') {
        //         total_gst += group.amount;
        //     } else {
        //         total_gst += group.cgst + group.sgst;
        //     }
        // }
        for (const key in combinedTaxGroups) {
            const group = combinedTaxGroups[key];
            if (group.taxType === 'IGST' && group.amount) {
                total_gst += group.amount;
            } else if (group.cgst !== undefined && group.sgst !== undefined) {
                total_gst += group.cgst + group.sgst;
            }
        }

        total_amount += total_gst;

        console.log('taxable Amount:', taxable_amount.amountCr);
        console.log('Total GST:', total_gst);
        console.log('Total Amount:', total_amount);

        // Instead of throwing an error, you might want to return the processed data
        return {
            ...previousData,
            total_gst,
            total_amount,
            supplier_id: taxable_amount.account_id,
        };
    }

    private getTaxType(accountNumber: string): string | null {
        if (accountNumber.includes('CGST')) return 'CGST';
        if (accountNumber.includes('SGST')) return 'SGST';
        if (accountNumber.includes('IGST')) return 'IGST';
        return null;
    }

    private getTaxPercentage(accountNumber: string): number {
        const match = accountNumber.match(/(\d+)%/);
        return match ? parseInt(match[1]) : 0;
    }

    private async createGstInwardEntry(
        trans_model: any,
        taxable_amount: any,
        supplier_id: any,
        without_tax_amount: number,
        tax_rate: string,
        cgst: number,
        sgst: number,
        igst: number,
        total_gst: number,
        total_amount: number,
        previousData: any,
        transaction: any,
    ) {
        await this.gstInwardTransaction.create(
            {
                transaction_type_id: trans_model.transaction_type_id,
                transaction_id: taxable_amount.transaction_id,
                transaction_row_id: taxable_amount.id,
                account_id: taxable_amount.account_id,
                supplier_id: supplier_id,
                taxable_amount: without_tax_amount,
                total_amount: total_amount,
                tax_rate,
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
    }
}
