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
export class BeforeDeleteDealerCheckDealerInAccounts extends BaseHook {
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
        console.log('Mo And Ro', previousData.data);
        const accounts = await this.accountModel.findAll({
            where: {
                dealer_id: previousData.data.id,
            },
            transaction,
        });

        if (accounts.length > 0) {
            console.log('accounts', accounts);
            throw new ValidationException({
                dealer: ['Dealer has already In Accounts'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
