import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { UserDTO } from '../../../../dto/user-token.dto';
import AccountDocuments from 'src/models/AccountDocuments';
import Document from 'src/models/Document';

@Injectable()
export class MoveDocumentInDocumentTableOnLoanAccountCreate extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Document)
        private documentModel: typeof Document,
        @InjectModel(AccountDocuments)
        private accountDocumentModel: typeof AccountDocuments,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'Entering Extra Info Data => ',
            previousData.data.extra_info,
        );
        previousData.data = await this._validateData(
            previousData.data,
            PendingLoanAccountCreateDataDTO,
        );

        const extraInfo = previousData.data.extra_info;
        // // Extract document IDs and values from extra_info
        // const documentEntries = Object.entries(extraInfo)
        //     .filter(([key, value]) => {
        //         const valueField = key.replace('_document_id', '');
        //         return (
        //             key.endsWith('_document_id') &&
        //             value &&
        //             extraInfo[valueField]
        //         );
        //     })
        //     .map(([key, documentId]) => {
        //         const valueField = key.replace('_document_id', '');
        //         const value = extraInfo[valueField];
        //         return { id: documentId, value: value };
        //     })
        //     .filter((entry) => entry.value !== ''); // Exclude entries with empty values

        // console.log('Document Entries:', documentEntries);

        // // throw new Error('Document Entries');
        // // Create entries in AccountDocuments table
        // try {
        //     for (const entry of documentEntries) {
        //         await this.accountDocumentModel.create(
        //             {
        //                 accounts_id: previousData.modelInstance.id,
        //                 documents_id: entry.id,
        //                 Description: entry.value,
        //                 submitted_on: previousData.user.workingDate.toString(),
        //             },
        //             {
        //                 transaction,
        //             },
        //         );
        //     }
        // } catch (error) {
        //     throw error;
        // }

        const documentEntries = Object.entries(extraInfo)
            .filter(([key, value]) => key.endsWith('_document_id') && value)
            .map(([key, documentId]) => {
                const valueField = key.replace('_document_id', '');
                const value = extraInfo[valueField];
                return { id: documentId, value: value };
            })
            .filter(
                (entry) =>
                    entry.value !== '' &&
                    entry.value !== null &&
                    entry.value !== undefined,
            );
        for (const entry of documentEntries) {
            try {
                await this.accountDocumentModel.create(
                    {
                        accounts_id: previousData.modelInstance.id,
                        documents_id: entry.id,
                        Description: entry.value.toString(), // Convert to string to ensure compatibility
                        submitted_on: previousData.user.workingDate.toString(),
                    },
                    {
                        transaction,
                    },
                );
            } catch (error) {
                console.error(
                    `Error saving document entry: ${JSON.stringify(entry)}`,
                    error,
                );
                // You might want to decide whether to throw the error or continue with the next entry
                // throw error;
            }
        }
        console.log('Previous Data:', previousData);
        console.log('Extra Info:', extraInfo);
        console.log('Document Entries to be saved:', documentEntries);
        // throw new Error('Invalid');
        return previousData;
    }
}
