import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import {
    ActionExecuteParams,
    ActionExecuteWithFilesParams,
} from 'src/qnatk/src';
import Agent from 'src/models/Agent';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRequest } from 'src/models/AccountTransactionRequest';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { FilesService } from 'src/files/files.service';

@Injectable()
export class ExecuteEditTransactionNarrationOnlyHook extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransactionRequest)
        private transactionRequestModel: typeof AccountTransactionRequest,
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        private fileService: FilesService,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteWithFilesParams<Agent>,
        transaction: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('data for execute edit', previousData.data);
        // console.log('previousData.files', previousData.files);
        // throw new Error(`Execute Transaction Edit`);
        let deletedRowsData = previousData.data.deletedRowsData;
        if (typeof deletedRowsData === 'string') {
            deletedRowsData = JSON.parse(deletedRowsData);
        }

        if (deletedRowsData && deletedRowsData.length > 0) {
            for (const relatedRowTrn of deletedRowsData) {
                const relatedTransaction = await this.transactionModel.findOne({
                    where: { id: relatedRowTrn.transaction_id },
                    transaction,
                });
                if (relatedTransaction) {
                    relatedTransaction.narration = previousData.data.narration;
                    relatedTransaction.transaction_reference_type =
                        previousData.data.transaction_reference_type;
                    relatedTransaction.transaction_reference =
                        previousData.data.transaction_reference;
                    relatedTransaction.receipt_date =
                        previousData.data.receipt_date;
                    console.log(
                        'previousData.files.length',
                        previousData.files,
                    );
                    await relatedTransaction.save({ transaction });
                    if (previousData.files !== undefined) {
                        const receiptImage = previousData.files.find(
                            (file) => file.fieldname === 'receipt_image',
                        );
                        if (receiptImage) {
                            await this.fileService.deleteFile(
                                relatedTransaction.receipt_image,
                            );
                        }
                        const receiptUpdateFile = previousData.files.find(
                            (file) => file.fieldname === 'receipt_image',
                        );
                        if (receiptUpdateFile) {
                            const receiptImagePath =
                                await this.fileService.uploadFile(
                                    `uploads/AccountTransaction/${relatedTransaction.id}`,
                                    'deposit_receipt',
                                    receiptUpdateFile,
                                );
                            relatedTransaction.receipt_image = receiptImagePath;
                            await relatedTransaction.save({ transaction });
                        }
                    }
                }
            }
        }
        // throw new Error('estimate');
        const requestType = await this.transactionRequestModel.findOne({
            where: {
                transaction_id: previousData.data.transaction_id,
                status: 'Request',
                request_type: 'Edit',
                // uuid: previousData.data.uuid,
            },
            transaction,
        });
        requestType.status = 'Completed';
        requestType.executed_by_id = previousData.user.id;
        await requestType.save({ transaction });

        return previousData;
    }
}
