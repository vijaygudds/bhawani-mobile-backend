import { Injectable } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import AccountDocuments from 'src/models/AccountDocuments';
import Premium from 'src/models/Premium';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { FilesService } from 'src/files/files.service';

@Injectable()
export class BeforeDeleteAccountCheckRelatedTransaction extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(AccountDocuments)
        private docModel: typeof AccountDocuments,
        @InjectModel(Premium)
        private premiumModel: typeof Premium,
        private qnatkControllerService: BhawaniQnatkControllerService,
        private fileService: FilesService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('transaction', previousData.data);
        const trRows = await this.rowModel.findAll({
            where: {
                [Op.or]: {
                    account_id: previousData.data.id,
                    reference_account_id: previousData.data.id,
                },
            },
            transaction,
        });

        if (trRows.length > 0) {
            throw new ValidationException({
                account_id: ['Accounts already have transactions'],
            });
        }

        // load all documents
        const documents = await this.docModel.findAll({
            where: { accounts_id: previousData.data.id },
            transaction,
        });

        for (const doc of documents) {
            // in loop delete like below
            await this.qnatkControllerService.executeAction<UserDTO>(
                'AccountDocument',
                'delete',
                { id: doc.id },
                previousData.user,
                false,
                transaction,
            );
        }

        const premiums = await this.premiumModel.findAll({
            where: { account_id: previousData.data.id },
            transaction,
        });

        for (const premium of premiums) {
            await this.qnatkControllerService.executeAction<UserDTO>(
                'Premium',
                'delete',
                { id: premium.id },
                previousData.user,
                false,
                transaction,
            );
        }

        if (previousData.data.doc_image) {
            await this.fileService.deleteFile(previousData.data.doc_image);
        }

        if (previousData.data.sig_image) {
            await this.fileService.deleteFile(previousData.data.sig_image);
        }

        return previousData;
    }
}
