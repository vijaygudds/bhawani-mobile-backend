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

import {
    CASH_ACCOUNT,
    SPACE,
    TRA_DEFAULT_ACCOUNT_DEPOSIT_ENTRY,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultAccountDepositDataDTO } from './default-account-deposit.dto';
import { FilesService } from 'src/files/files.service';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';

@Injectable()
export class validateDefaultAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private fileService: FilesService,
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteWithFilesParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteWithFilesParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >
    > {
        // console.log('previousData-General-GSTdeposit  031 file=> ');
        // console.log('previousData.files==>  ', previousData.files);

        // if (!previousData.files || previousData.files.length == 0)
        //     return previousData;
        // console.log('previousData', previousData.files);
        // console.log(
        //     'after 90 update images  ',
        //     previousData.data.transaction_id,
        // );
        // console.log(
        //     'after 90 update images  ',
        //     previousData.data.transaction_uuid,
        // );

        // const trModel = await this.transactionModel.findAll({
        //     where: {
        //         uuid: previousData.data.transaction_uuid,
        //     },
        //     transaction,
        // });
        // console.log('trModel', trModel);
        // const receiptImagePath = await this.fileService.uploadFile(
        //     `uploads/AccountTransaction/${previousData.data.transaction_id}`,
        //     'deposit_receipt',
        //     previousData.files[0],
        // );
        // console.log('files Path', receiptImagePath);
        // if (trModel.length > 0) {
        //     for (const tr of trModel) {
        //         // console.log(
        //         //     'previousData.data.receipt_date',
        //         //     previousData.data.receipt_date,
        //         // );
        //         if (previousData.data.receipt_date !== 'null') {
        //             tr.receipt_date = previousData.data.receipt_date;
        //         }
        //         tr.receipt_image = receiptImagePath;
        //         if (previousData.data.receipt_date !== 'null') {
        //             tr.receipt_date = previousData.data.receipt_date;
        //         }
        //         await tr.save({ transaction });
        //     }
        // }
        const trModel = await this.transactionModel.findAll({
            where: {
                uuid: previousData.data.transaction_uuid,
            },
            transaction,
        });

        // receipt_date update - files ke bina bhi chalega
        if (previousData.data.receipt_date !== 'null' && trModel.length > 0) {
            for (const tr of trModel) {
                tr.receipt_date = previousData.data.receipt_date;
                await tr.save({ transaction });
            }
        }

        // receipt_image update - sirf tab jab file aayi ho
        if (previousData.files && previousData.files.length > 0) {
            const receiptImagePath = await this.fileService.uploadFile(
                `uploads/AccountTransaction/${previousData.data.transaction_id}`,
                'deposit_receipt',
                previousData.files[0],
            );

            for (const tr of trModel) {
                tr.receipt_image = receiptImagePath;
                await tr.save({ transaction });
            }
        }
        // throw new Error('image file not found');
        return previousData;
    }
}
