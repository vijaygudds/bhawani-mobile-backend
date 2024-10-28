import { Injectable } from '@nestjs/common';
import SMAccount from '../../../../models/Accounts/SM/SMAccount';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { SMAccountDataDTO } from './sm-account-create.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';

@Injectable()
export class SaveSignatureFileForSMAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<SMAccount, SMAccountDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<SMAccount, SMAccountDataDTO>> {
        console.log('previousData.files', previousData.files);
        const signatureFile = previousData.files.find(
            (file) => file.fieldname === 'signature_file',
        );
        const filePath = await this.fileService.uploadFile(
            `uploads/Accounts/SM/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            signatureFile,
        );

        previousData.modelInstance.sig_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
