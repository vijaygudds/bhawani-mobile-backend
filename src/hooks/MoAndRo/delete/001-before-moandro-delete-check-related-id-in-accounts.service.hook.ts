import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import RoAccountAssociation from 'src/models/RoAccountAssociation';

@Injectable()
export class BeforeDeleteMoAndRoCheckRelatedAccountsAssign extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(RoAccountAssociation)
        private roAccountAssociationModel: typeof RoAccountAssociation,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Mo And Ro', previousData.data);
        const accounts = await this.accountModel.findAll({
            where: {
                mo_id: previousData.data.id,
            },
            transaction,
        });

        if (accounts.length > 0) {
            console.log('accounts', accounts);
            throw new ValidationException({
                account_id: ['MO ANd Ro already have Accounts'],
            });
        }
        const associateAccount = await this.roAccountAssociationModel.findAll({
            where: {
                mo_id: previousData.data.id,
            },
            transaction,
        });

        if (associateAccount.length > 0) {
            console.log('associate', associateAccount);
            throw new ValidationException({
                mo_id: ['MO ANd Ro already In Association Records'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
