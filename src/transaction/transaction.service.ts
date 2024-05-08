import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import Account from '../models/Account';
import { AccountTransaction } from '../models/AccountTransaction';
import { Transaction } from 'sequelize';
import { AccountTransactionRow } from '../models/AccountTransactionRow';
import { VoucherService } from '../voucher/voucher.service';
import TransactionType from '../models/TransactionType';
import { HelperService } from '../helper/helper.service';
import { TransactionContext } from './transaction-context';
import { HooksService } from '../qnatk/src';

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
        transaction_reference_type?: 'cash' | 'online' | 'cheque',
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
}
