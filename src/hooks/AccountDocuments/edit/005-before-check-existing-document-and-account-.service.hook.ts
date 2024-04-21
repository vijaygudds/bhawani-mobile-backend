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
        // await this.validateData(previousData.data, SMAccountDataDTO);
        console.log('edit document previousData', previousData.data);
        const existing_documentAndOnAccount = await this.documentModel.findOne({
            where: {
                accounts_id: previousData.data.accounts_id,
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
        });
        if (existing_documentAndOnAccount) {
            throw new ValidationException({
                documents_id: ['Document is Already Added On this Account : '],
            });
        }

        return previousData;
    }
}
