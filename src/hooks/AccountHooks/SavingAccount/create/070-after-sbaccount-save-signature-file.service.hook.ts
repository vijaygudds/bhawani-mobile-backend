import { Injectable } from '@nestjs/common';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { SavingAccountCreateDataDTO } from './saving-account-create.dto';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class SaveSignatureFileForSavingAccountOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            SavingAccount,
            SavingAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log('previousData.files', previousData.files);

        const filePath = await this.fileService.uploadFile(
            `uploads/Accounts/Saving/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            previousData.files[0],
        );

        previousData.modelInstance.sig_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
