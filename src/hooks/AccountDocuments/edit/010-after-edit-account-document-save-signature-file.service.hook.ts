import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { FilesService } from 'src/files/files.service';

@Injectable()
export class AfterEditAccountDocumentUpdateFileForAccount extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<DefaultAccount>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        console.log('previousData.files', previousData.data);
        // const filePath = await this.fileService.uploadFile(
        //     `uploads/Accounts/Documents/Account_${previousData.modelInstance.AccountNumber}`,
        //     'signature',
        //     previousData.files[0],
        // );

        // previousData.modelInstance.sig_image = filePath;
        // await previousData.modelInstance.save({ transaction });
        const sanitizedDocumentName = previousData.data.document_name.replace(
            /[^a-zA-Z0-9]/g,
            '',
        );
        console.log('sanitizedDocumentName', sanitizedDocumentName);
        const uniqueBaseName = `${sanitizedDocumentName}_${Date.now()}`;
        console.log('uniqueBaseName', uniqueBaseName);
        // throw new Error('previousData');
        const filePath = await this.fileService.uploadFile(
            `uploads/${previousData.data.id_field}/${previousData.data.id_value}`,
            uniqueBaseName,
            previousData.files[0],
        );

        previousData.modelInstance.doc_image = filePath;
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
