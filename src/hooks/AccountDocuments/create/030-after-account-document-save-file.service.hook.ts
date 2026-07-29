import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import AccountDocuments from 'src/models/AccountDocuments';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { AccountDocumentsDataDTO } from './account-document-create.dto';

@Injectable()
export class SaveDocFileForAccountDocumentOnAssociate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            AccountDocuments,
            AccountDocumentsDataDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterHookParamsWithFiles<AccountDocuments, AccountDocumentsDataDTO>
    > {
        console.log('previousData.files', previousData.data);
        console.log('previousData.files', previousData.files);
        if (previousData.files === undefined) return previousData;
        const sanitizedDocumentName = previousData.data.document_name.replace(
            /[^a-zA-Z0-9]/g,
            '',
        );
        console.log('previousData.data', previousData.data);
        const uniqueBaseName = `${sanitizedDocumentName}_${Date.now()}`;
        console.log('uniqueBaseName', uniqueBaseName);
        const filePath = await this.fileService.uploadFile(
            `uploads/${previousData.data.id_field}/${previousData.data.id_value}`,
            uniqueBaseName,
            previousData.files[0],
        );
        console.log('filePath', filePath);
        // throw new Error('sanitizedDocumentName');
        previousData.modelInstance.doc_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
