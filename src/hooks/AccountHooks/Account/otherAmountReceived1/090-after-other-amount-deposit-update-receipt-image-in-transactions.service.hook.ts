import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import {
    AfterActionExecuteParams,
    AfterActionExecuteWithFilesParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { FilesService } from 'src/files/files.service';
import { OtherAmountReceivedAccountTransactionDataDTO } from './otherAmount-accounts-trasnaction-dto';
import Account from 'src/models/Account';

@Injectable()
export class AfterDepositOtherAmountUpdateReceiptImageOnRelatedTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private fileService: FilesService,
        private accountService: AccountService,
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteWithFilesParams<
            Account,
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteWithFilesParams<
            Account,
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >
    > {
        const trModel = await this.transactionModel.findAll({
            where: {
                uuid: previousData.data.transaction_uuid,
            },
            transaction,
        });
        if (previousData.data.receipt_date !== 'null') {
            if (trModel.length > 0) {
                if (trModel) {
                    for (const tr of trModel) {
                        // tr.receipt_image = receiptImagePath;
                        // tr.receipt_date = previousData.data.receipt_date;
                        if (previousData.data.receipt_date !== 'null') {
                            tr.receipt_date = previousData.data.receipt_date;
                        }
                        await tr.save({ transaction });
                    }
                }
            }
        }
        // console.log('files', previousData.files);
        // console.log('trModel', trModel);
        // throw new Error('file save');

        if (!previousData.files || previousData.files.length == 0)
            return previousData;
        console.log('previousData.data.Amount  ', previousData.data.Amount);
        console.log(
            'after 90 update images  ',
            previousData.data.transaction_id,
        );
        console.log(
            'after 90 update imagescfffff  ',
            previousData.data.transaction_uuid,
        );

        console.log('trModel', trModel);
        const receiptImagePath = await this.fileService.uploadFile(
            `uploads/AccountTransaction/${previousData.data.transaction_id}`,
            'deposit_receipt',
            previousData.files[0],
        );
        console.log('files Path', receiptImagePath);
        if (trModel) {
            for (const tr of trModel) {
                tr.receipt_image = receiptImagePath;
                // tr.receipt_date = previousData.data.receipt_date;
                // if (previousData.data.receipt_date !== 'null') {
                //     tr.receipt_date = previousData.data.receipt_date;
                // }
                await tr.save({ transaction });
            }
        }
        console.log('previous data', previousData.data);
        // throw new Error('Could not');
        return previousData;
    }
}
