import { Injectable } from '@nestjs/common';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { DDSAccountCreateDataDTO } from './DDS-account-create.dto';

@Injectable()
export class SaveSignatureFileForDDSAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            DDSAccount,
            DDSAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<DDSAccount, DDSAccountCreateDataDTO>> {
        console.log('previousData.files', previousData.files);

        const filePath = await this.fileService.uploadFile(
            `uploads/Accounts/DDS/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            previousData.files[0],
        );

        previousData.modelInstance.sig_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
