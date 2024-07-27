import { Injectable } from '@nestjs/common';
import {
    AfterHookParamsWithFiles,
    BeforeHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';
import { FDAccountCreateDataDTO } from './FD-account-create.dto';

@Injectable()
export class SaveSignatureFileForFDAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            FDAccount,
            FDAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<FDAccount, FDAccountCreateDataDTO>> {
        console.log('previousData.files', previousData.files);

        const filePath = await this.fileService.uploadFile(
            `uploads/Accounts/FD/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            previousData.files[0],
        );

        previousData.modelInstance.sig_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
