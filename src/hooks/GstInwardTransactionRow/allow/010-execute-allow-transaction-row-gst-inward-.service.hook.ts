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

interface TaxGroup {
    igst?: number;
    cgst?: number;
    sgst?: number;
    taxRate?: string;
}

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
        console.log('data for allow execute', previousData.user.workingDate);
        const trans_model = await this.transactionModel.findOne({
            where: { id: previousData.data.transaction_id },
            order: [['id', 'DESC']],
            transaction,
        });

        const trRows = await this.rowModel.findAll({
            where: {
                transaction_id: previousData.data.transaction_id,
                amountDr: { [Op.gt]: 0 }, // Only get rows with amountDr > 0
            },
            order: [['id', 'ASC']],
            transaction,
        });

        let currentSupplier = null;
        let currentTaxGroup: TaxGroup = {};
        const entries = [];

        for (const tr of trRows) {
            const account = await this.accountModel.findOne({
                where: { id: tr.account_id },
                transaction,
            });

            if (account) {
                const accountNumber = account.AccountNumber;
                const taxType = this.getTaxType(accountNumber);

                if (!taxType) {
                    // This is a supplier entry
                    if (currentSupplier) {
                        // Save the previous entry
                        entries.push(
                            this.createEntryFromTaxGroup(
                                currentSupplier,
                                currentTaxGroup,
                                trans_model,
                                previousData,
                            ),
                        );
                    }
                    // Start a new entry
                    currentSupplier = {
                        account_id: tr.account_id,
                        supplier_id: account.related_type_id,
                        taxable_amount: tr.amountDr,
                        branch_id: tr.branch_id,
                    };
                    currentTaxGroup = {};
                } else {
                    // This is a tax entry
                    const taxPercentage = this.getTaxPercentage(accountNumber);

                    if (taxType === 'IGST') {
                        currentTaxGroup.igst =
                            (currentTaxGroup.igst || 0) + tr.amountDr;
                        currentTaxGroup.taxRate = `IGST ${taxPercentage}%`;
                    } else {
                        currentTaxGroup[taxType.toLowerCase()] =
                            (currentTaxGroup[taxType.toLowerCase()] || 0) +
                            tr.amountDr;
                        currentTaxGroup.taxRate = `GST ${taxPercentage}%`;
                    }
                }
            }
        }

        // Don't forget to add the last entry
        if (currentSupplier) {
            entries.push(
                this.createEntryFromTaxGroup(
                    currentSupplier,
                    currentTaxGroup,
                    trans_model,
                    previousData,
                ),
            );
        }

        // Create GSTInward entries
        for (const entry of entries) {
            await this.createGstInwardEntry(entry, transaction);
            console.log('entries created===>', entry);
        }

        // Calculate totals
        const totals = entries.reduce(
            (acc, entry) => {
                acc.total_gst += entry.total_gst;
                acc.total_amount += entry.total_amount;
                return acc;
            },
            { total_gst: 0, total_amount: 0 },
        );

        // throw new Error('test');

        return {
            ...previousData,
            ...totals,
        };
    }

    private createEntryFromTaxGroup(
        supplier,
        taxGroup,
        trans_model,
        previousData,
    ) {
        const total_gst =
            (taxGroup.cgst || 0) + (taxGroup.sgst || 0) + (taxGroup.igst || 0);
        const total_amount = supplier.taxable_amount + total_gst;

        return {
            transaction_type_id: trans_model.transaction_type_id,
            transaction_id: trans_model.id,
            transaction_row_id: previousData.data.id,
            account_id: supplier.account_id,
            supplier_id: supplier.supplier_id,
            taxable_amount: supplier.taxable_amount,
            total_amount: total_amount,
            tax_rate: taxGroup.taxRate,
            cgst: taxGroup.cgst || 0,
            sgst: taxGroup.sgst || 0,
            igst: taxGroup.igst || 0,
            total_gst: total_gst,
            transaction_created_at: trans_model.created_at,
            branch_id: supplier.branch_id,
            invoice_no: trans_model.invoice_no,
            status: 'Purchase',
            allow_date: previousData.user.workingDate.toString(false),
        };
    }

    private async createGstInwardEntry(entry, transaction) {
        await this.gstInwardTransaction.create(entry, { transaction });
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
}
