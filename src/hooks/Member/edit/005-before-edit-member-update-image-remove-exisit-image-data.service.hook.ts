import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { Op, Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from 'src/models/Member';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class BeforeUpdateImageRemoveExistingImageOnMember extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private fileService: FilesService,
        @InjectModel(Member)
        private memberModel: typeof Member,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<Member>,
        transaction: Transaction,
    ) {
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        console.log('model', previousData.data.primaryKey);
        const member = await this.memberModel.findOne({
            where: {
                id: previousData.data.primaryKey,
            },
            transaction,
        });
        console.log('model', member.photo_image);
        await this.fileService.deleteFile(member.photo_image);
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
