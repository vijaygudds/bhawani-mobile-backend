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

@Injectable()
export class ExecuteCancelInvoiceRelatedTransaction extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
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
        console.log(
            'before INovice Cancel Adjust  transaction Rows',
            previousData.modelInstance,
        );
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_INVOICE_CANCEL,
            ),
            previousData.user.branch_id,
            'Being Invoice Cancel',
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
            previousData.modelInstance.transaction_reference_type,
            previousData.modelInstance.transaction_reference,
        );
        const reAdjustRowsData = previousData.data.transactionRows;

        if (reAdjustRowsData && reAdjustRowsData.length > 0) {
            for (const rows of reAdjustRowsData) {
                if (rows.side === 'DR') {
                    const crAccount = await this.accountModel.findOne({
                        where: {
                            id: rows.account_id,
                        },
                        transaction,
                    });
                    await trans.addCreditAccount(
                        crAccount.AccountNumber,
                        rows.amountDr,
                    );
                } else {
                    const drAccount = await this.accountModel.findOne({
                        where: {
                            id: rows.account_id,
                        },
                        transaction,
                    });
                    await trans.addDebitAccount(
                        drAccount.AccountNumber,
                        rows.amountCr,
                    );
                }
            }
        }

        const cancelInvoice = await this.transactionModel.findOne({
            where: { id: previousData.modelInstance.id },
            transaction,
        });
        if (cancelInvoice) {
            cancelInvoice.is_invoice_cancel = true;
            await cancelInvoice.save({ transaction });
        }
        // console.log(
        //     'previousData.data.transaction_id ',
        //     previousData.data.transaction_id,
        // );
        await trans.execute();
        // console.log(
        //     'remove Trasanction Row Hook Working ',
        //     previousData.data.transactionRows,
        // );
        // throw new Error('beforevfdf');
        return previousData;
    }
}
