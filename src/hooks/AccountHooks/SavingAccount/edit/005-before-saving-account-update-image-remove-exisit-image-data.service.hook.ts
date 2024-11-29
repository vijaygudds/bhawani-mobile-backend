import { Injectable } from '@nestjs/common';

import {
    BeforeActionExecuteParams,
    BeforeHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Op, Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { InjectModel } from '@nestjs/sequelize';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';

@Injectable()
export class BeforeUpdateImageRemoveExistingImageOnThisSavingAccount extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private fileService: FilesService,
        @InjectModel(SavingAccount)
        private accountModel: typeof SavingAccount,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<SavingAccount>,
        transaction: Transaction,
    ) {
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        const account = await this.accountModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        console.log('model', account.sig_image);
        await this.fileService.deleteFile(account.sig_image);
        // const filePath = await this.fileService.uploadFile(
        //     `uploads/Accounts/DDS/Account_${previousData.data.AccountNumber}`,
        //     'image',
        //     previousData.files[0],
        // );
        // throw new Error('Invalid');
        return previousData;
        // transactions: accountTransactions,
    }
}
