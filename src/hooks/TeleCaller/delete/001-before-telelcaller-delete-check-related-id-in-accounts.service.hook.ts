import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import TeleCallerAccountHistory from 'src/models/TeleCallerAccountHistory';

@Injectable()
export class BeforeDeleteTeleCallerCheckRelatedAccountsAssign extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(TeleCallerAccountHistory)
        private teleCallerHistoryModel: typeof TeleCallerAccountHistory,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('TeleCaller', previousData.data);
        const accounts = await this.accountModel.findAll({
            where: {
                telecaller_id: previousData.data.id,
            },
            transaction,
        });

        if (accounts.length > 0) {
            console.log('accounts', accounts);
            throw new ValidationException({
                account_id: ['TeleCaller already have Accounts'],
            });
        }
        const associateAccount = await this.teleCallerHistoryModel.findAll({
            where: {
                telecaller_id: previousData.data.id,
            },
            transaction,
        });

        if (associateAccount.length > 0) {
            console.log('associate', associateAccount);
            throw new ValidationException({
                mo_id: ['TeleCaller already In Association Records'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
