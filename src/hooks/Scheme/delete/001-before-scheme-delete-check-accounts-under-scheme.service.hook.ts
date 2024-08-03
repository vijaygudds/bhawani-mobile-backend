import { Injectable } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Branch from 'src/models/Branch';
import Scheme from 'src/models/Scheme';

@Injectable()
export class BeforeDeleteSchemeCheckUnderAccounts extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // Delete all aconsole.log('Documents ', previousData.data);
        const accountDoc = await this.accountModel.findAll({
            where: {
                scheme_id: previousData.data.id,
            },
            transaction,
        });

        if (accountDoc.length > 0) {
            console.log('accounts', accountDoc);
            throw new ValidationException({
                scheme: [
                    ' this scheme cannot be delete because this has already used in accounts',
                ],
            });
        }

        return previousData;
    }
}
