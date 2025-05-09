import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import Account from '../models/Account';
import { AccountTransaction } from '../models/AccountTransaction';
import { Op, Transaction } from 'sequelize';
import { AccountTransactionRow } from '../models/AccountTransactionRow';
import { VoucherService } from '../voucher/voucher.service';
import TransactionType from '../models/TransactionType';
import { HelperService } from '../helper/helper.service';
import { TransactionContext } from './transaction-context';
import { HooksService } from '../qnatk/src';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class TransactionService {
    private transactionTypeIds: Map<string, number> = new Map();

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private transactionRowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        private voucherService: VoucherService,
        @InjectModel(TransactionType)
        private transactionTypeModel: typeof TransactionType,
        private helperService: HelperService,
        private hookService: HooksService,
    ) {}

    createNewTransaction(
        transactionTypeId: number,
        branchId: number,
        narration: string,
        transactionDate: string,
        staff_id: number,
        onlyTransaction: boolean,
        sequelizeTransaction: Transaction,
        reference_id?: number,
        transaction_reference_type?: 'cash' | 'online' | 'cheque' | 'transfer',
        transaction_reference?: string,
        uuid?: string,
    ): TransactionContext {
        return new TransactionContext(
            this.transactionModel,
            this.transactionRowModel,
            this.accountModel,
            this.voucherService,
            this.transactionTypeModel,
            this.helperService,
            this.hookService,
            sequelizeTransaction,
            {
                transactionTypeId,
                branchId,
                narration,
                transactionDate,
                staff_id,
                onlyTransaction,
                reference_id,
                transaction_reference_type,
                transaction_reference,
            },
            uuid,
        );
    }

    public async getTransactionTypeId(
        transactionType: string,
    ): Promise<number> {
        if (this.transactionTypeIds.has(transactionType)) {
            return this.transactionTypeIds.get(transactionType);
        } else {
            const transaction_type = await this.transactionTypeModel.findOne({
                where: { name: transactionType },
            });

            if (!transaction_type) {
                throw new Error(
                    `Transaction Type ${transactionType} not found`,
                );
            }

            return transaction_type.id;
        }
    }
    // public async newInvoiceNumber(
    //     transaction_date: Date | null,
    //     user: UserDTO,
    //     transaction,
    // ): Promise<number> {
    //     // const financialYear = transaction_date.getFinancialYear('both');
    //     const financialYear = user.workingDate.getFinancialYear('both');
    //     const financialYearStartDate = financialYear.startDate;
    //     const financialYearEndDate = financialYear.endDate + ' 23:59:59';
    //     // const f_year = await this..getFinancialYear(transaction_date);
    //     // const start_date = f_year.start_date;
    //     // const end_date = transaction_date;
    //     console.log('financialYearStartDate   ===== ', financialYearStartDate);
    //     console.log('financialYearEndDate   ===== ', financialYearEndDate);

    //     const last_inv_no: number = await this.transactionModel.max(
    //         'invoice_no',
    //         {
    //             where: {
    //                 created_at: {
    //                     [Op.gte]: financialYearStartDate,
    //                     [Op.lt]: financialYearEndDate,
    //                 },
    //                 is_sale_invoice: true,
    //             },
    //             transaction,
    //         },
    //     );
    //     console.log('last_inv_no===== ', last_inv_no);
    //     if (last_inv_no === null) return 1;

    //     const new_inv_no = parseInt(String(last_inv_no)) + 1;

    //     //if(new_inv_no < 766) return 767;
    //     console.log('new_inv_no =====>>>>> ', new_inv_no);
    //     return new_inv_no;
    // }
    // public async newInvoiceNumber(
    //     transaction_date: Date | null,
    //     user: UserDTO,
    //     transaction,
    // ): Promise<number> {
    //     const financialYear = user.workingDate.getFinancialYear('both');
    //     const financialYearStartDate = financialYear.startDate;
    //     const financialYearEndDate = financialYear.endDate + ' 23:59:59';

    //     console.log('financialYearStartDate   ===== ', financialYearStartDate);
    //     console.log('financialYearEndDate   ===== ', financialYearEndDate);

    //     const invoices = await this.transactionModel.findAll({
    //         attributes: ['invoice_no'],
    //         where: {
    //             created_at: {
    //                 [Op.gte]: financialYearStartDate,
    //                 [Op.lt]: financialYearEndDate,
    //             },
    //             is_sale_invoice: true,
    //         },
    //         transaction,
    //     });

    //     const maxInvoiceNo = invoices.reduce((max, invoice) => {
    //         const currentInvoiceNo =
    //             typeof invoice.invoice_no === 'string'
    //                 ? parseInt(invoice.invoice_no, 10)
    //                 : invoice.invoice_no;
    //         return isNaN(currentInvoiceNo)
    //             ? max
    //             : Math.max(max, currentInvoiceNo);
    //     }, 0);

    //     console.log('maxInvoiceNo ===== ', maxInvoiceNo);

    //     const newInvoiceNo = maxInvoiceNo + 1;

    //     console.log('newInvoiceNo =====>>>>> ', newInvoiceNo);
    //     return newInvoiceNo;
    // }
    public async newInvoiceNumber(
        transaction_date: Date | null,
        user: UserDTO,
        transaction,
    ): Promise<number> {
        const financialYear = user.workingDate.getFinancialYear('both');
        const financialYearStartDate = financialYear.startDate;
        const financialYearEndDate = financialYear.endDate + ' 23:59:59';

        console.log('financialYearStartDate   ===== ', financialYearStartDate);
        console.log('financialYearEndDate   ===== ', financialYearEndDate);
        const maxInvoiceNo = (await this.transactionModel.max('SaleInvoiceNo', {
            where: {
                created_at: {
                    [Op.gte]: financialYearStartDate,
                    [Op.lt]: financialYearEndDate,
                },
                is_sale_invoice: true,
            },
            transaction,
        })) as number;

        // const invoices = await this.transactionModel.findAll({
        //     attributes: ['SaleInvoiceNo'],
        //     where: {
        //         created_at: {
        //             [Op.gte]: financialYearStartDate,
        //             [Op.lt]: financialYearEndDate,
        //         },
        //         is_sale_invoice: true,
        //     },
        //     transaction,
        // });

        // Since SaleInvoiceNo is an integer type, we don't need to parse it
        // const maxInvoiceNo = invoices.reduce((max, invoice) => {
        //     return Math.max(max, invoice.SaleInvoiceNo || 0);
        // }, 0);

        console.log('maxInvoiceNo ===== ', maxInvoiceNo);
        const newInvoiceNo = maxInvoiceNo + 1;
        console.log('newInvoiceNo =====>>>>> ', newInvoiceNo);
        // throw new Error('maxInvoiceNo');

        return newInvoiceNo;
    }
}
