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
import AccountGuarantors from 'src/models/AccountGuarantor';
import JointMember from 'src/models/JointMember';
import { GSTInward } from 'src/models/GSTInward';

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
        @InjectModel(AccountGuarantors)
        private guarantorModel: typeof AccountGuarantors,
        @InjectModel(AccountDocuments)
        private docModel: typeof AccountDocuments,
        @InjectModel(Premium)
        private premiumModel: typeof Premium,
        @InjectModel(JointMember)
        private jointMemberModel: typeof JointMember,
        @InjectModel(GSTInward)
        private outWordModel: typeof GSTInward,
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
                'AccountDocuments',
                'delete',
                { id: doc.id },
                previousData.user,
                false,
                transaction,
            );
        }

        await this.premiumModel.destroy({
            where: { account_id: previousData.data.id },
            transaction,
        });
        await this.guarantorModel.destroy({
            where: { account_id: previousData.data.id },
            transaction,
        });

        if (previousData.data.doc_image) {
            await this.fileService.deleteFile(previousData.data.doc_image);
        }

        if (previousData.data.sig_image) {
            await this.fileService.deleteFile(previousData.data.sig_image);
        }

        // load all Joint Member
        const jointMember = await this.jointMemberModel.findAll({
            where: { account_id: previousData.data.id },
            transaction,
        });

        for (const jm of jointMember) {
            // in loop delete like below
            await this.qnatkControllerService.executeAction<UserDTO>(
                'JointMember',
                'delete',
                { id: jm.id },
                previousData.user,
                false,
                transaction,
            );
        }
        // load all Sales Invoice
        const saleInvoice = await this.outWordModel.findAll({
            where: { account_id: previousData.data.id, status: 'Sale' },
            transaction,
        });
        console.log('sales', saleInvoice);
        for (const si of saleInvoice) {
            // in loop delete like below
            await this.qnatkControllerService.executeAction<UserDTO>(
                'GSTInward',
                'undo',
                {
                    id: si.id,
                    account_id: si.account_id,
                    transaction_id: si.transaction_id,
                },
                previousData.user,
                false,
                transaction,
            );
        }

        return previousData;
    }
}
