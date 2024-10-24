import { Injectable } from '@nestjs/common';
import {
    AfterHookParamsWithFiles,
    BeforeHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { MisAccountCreateDataDTO } from './Mis-account-create.dto';
import MISAccount from 'src/models/Accounts/FixedAndMis/MISAccount';

@Injectable()
export class SaveSignatureFileForMISAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            MISAccount,
            MisAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<MISAccount, MisAccountCreateDataDTO>> {
        console.log('previousData.files', previousData.files);

        const filePath = await this.fileService.uploadFile(
            `uploads/Accounts/MIS/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            previousData.files[0],
        );

        previousData.modelInstance.sig_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
