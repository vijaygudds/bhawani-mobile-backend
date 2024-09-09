import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { BeforeHookParamsWithFiles } from 'src/qnatk/src';
import AccountDocuments from 'src/models/AccountDocuments';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Document from 'src/models/Document';
import { AccountDocumentsDataDTO } from '../create/account-document-create.dto';
import { FilesService } from 'src/files/files.service';
@Injectable()
export class CheckExistingDocumentImageOnDocument extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountDocuments)
        private documentModel: typeof AccountDocuments,
        private fileService: FilesService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<AccountDocumentsDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<AccountDocumentsDataDTO>> {
        // await this._validateData(previousData.data, SMAccountDataDTO);
        console.log('delete previous', previousData.data);
        const findRelatedDocumentRow = await this.documentModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        if (findRelatedDocumentRow.doc_image) {
            await this.fileService.deleteFile(findRelatedDocumentRow.doc_image);
        }

        return previousData;
    }
}
