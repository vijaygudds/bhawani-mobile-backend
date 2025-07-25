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
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { FilesService } from 'src/files/files.service';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import RDAccount from 'src/models/Accounts/RD/RDAccount';

@Injectable()
export class AfterRecurringDepositUpdateReceiptImageOnDepositTransaction extends BaseHook {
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
            RDAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteWithFilesParams<
            RDAccount,
            AccountDepositDataDTO,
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
        if (!previousData.files || previousData.files.length == 0)
            return previousData;
        console.log('previousData', previousData.files);
        console.log(
            'after 90 update images  ',
            previousData.data.transaction_id,
        );
        console.log(
            'after 90 update images  ',
            previousData.data.transaction_uuid,
        );

        // console.log('trModel', trModel);
        // const receiptImagePath = await this.fileService.uploadFile(
        //     `uploads/AccountTransaction/${previousData.data.transaction_id}`,
        //     'deposit_receipt',
        //     previousData.files[0],
        // );
        // console.log('files Path', receiptImagePath);
        // if (trModel.length > 0) {
        //     for (const tr of trModel) {
        //         tr.receipt_image = receiptImagePath;
        //         await tr.save({ transaction });
        //     }
        // }

        const receiptImage = previousData.files.find(
            (file) => file.fieldname === 'receipt_image',
        );
        if (receiptImage) {
            const receiptImagePath = await this.fileService.uploadFile(
                `uploads/AccountTransaction/${previousData.data.transaction_id}`,
                'deposit_receipt',
                receiptImage,
            );
            console.log('files Path', receiptImagePath);
            if (trModel.length > 0) {
                for (const tr of trModel) {
                    // tr.receipt_date = previousData.data.receipt_date;
                    // if (previousData.data.receipt_date !== 'null') {
                    //     tr.receipt_date = previousData.data.receipt_date;
                    // }
                    tr.receipt_image = receiptImagePath;
                    await tr.save({ transaction });
                }
            }
        }
        // throw new Error(`Error saving transaction  `);
        return previousData;
    }
}
