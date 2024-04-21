import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';

@Injectable()
export class SaveSignatureFileForDDSAccountOnEdit extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<DDSAccount>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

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
