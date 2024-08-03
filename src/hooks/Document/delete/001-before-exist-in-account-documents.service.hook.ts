import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import AccountDocuments from 'src/models/AccountDocuments';

@Injectable()
export class BeforeDeleteDocumentCheckIDExistInAccountDocumentsTable extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountDocuments)
        private accountDocumentModel: typeof AccountDocuments,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Documents ', previousData.data);
        const accountDoc = await this.accountDocumentModel.findAll({
            where: {
                documents_id: previousData.data.id,
            },
            transaction,
        });

        if (accountDoc.length > 0) {
            console.log('accounts', accountDoc);
            throw new ValidationException({
                documents_id: ['MO ANd Ro already have Accounts'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
