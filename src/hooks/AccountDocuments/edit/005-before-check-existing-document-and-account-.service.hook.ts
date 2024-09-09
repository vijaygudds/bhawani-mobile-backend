import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { BeforeHookParamsWithFiles } from 'src/qnatk/src';
import AccountDocuments from 'src/models/AccountDocuments';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Document from 'src/models/Document';
import { AccountDocumentsDataDTO } from '../create/account-document-create.dto';
@Injectable()
export class CheckExistingDocumentOnAccountEdit extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountDocuments)
        private documentModel: typeof AccountDocuments,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<AccountDocumentsDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<AccountDocumentsDataDTO>> {
        // await this._validateData(previousData.data, SMAccountDataDTO);
        console.log('edit document previousData', previousData.data);
        // Fetch the existing document for comparison
        // Fetch the existing document entry for comparison
        // Convert documents_id to number if it's a string
        const documentsId = Number(previousData.data.documents_id);
        const existingDocumentEntry = await this.documentModel.findOne({
            where: {
                id: previousData.data.id, // Assuming `id` is the primary key for the AccountDocuments entry
            },
            transaction,
        });

        // console.log('existing doc id ', existingDocumentEntry);
        // throw new Error('existing');
        // Check if the document exists and if the IDs are different
        if (existingDocumentEntry.documents_id !== documentsId) {
            console.log(
                'existing===... ',
                typeof previousData.data.documents_id,
            );
            const existingDocumentWithSameId = await this.documentModel.findOne(
                {
                    where: {
                        [previousData.data.id_field]:
                            previousData.data.id_value,
                        documents_id: previousData.data.documents_id,
                    },
                    include: [
                        {
                            model: Document,
                            as: 'document',
                            where: {
                                is_multiple: false,
                            },
                        },
                    ],
                    transaction,
                },
            );

            if (existingDocumentWithSameId) {
                throw new ValidationException({
                    documents_id: [
                        'Document is Already Added On this Account: ',
                    ],
                });
            }
        }
        return previousData;
    }
}
