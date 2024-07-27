import { Injectable } from '@nestjs/common';
import {
    AfterHookParamsWithFiles,
    BeforeHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import CurrentAccount from 'src/models/Accounts/Current/CurrentAccount';
import { CurrentAccountCreateDataDTO } from './current-account-create.dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class SaveSignatureFileForCurrentAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            CurrentAccount,
            CurrentAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<any>> {
        console.log('previousData.files', previousData.files);

        const filePath = await this.fileService.uploadFile(
            `uploads/Accounts/Current/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            previousData.files[0],
        );

        previousData.modelInstance.sig_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
