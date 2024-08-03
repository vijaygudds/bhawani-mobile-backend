import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class BeforeDeleteSupplierCheckSupplierInAccounts extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Supplier', previousData.data);
        // throw new Error('this hook is pending ');
        const accounts = await this.accountModel.findAll({
            where: {
                related_type_id: previousData.data.id,
            },
            transaction,
        });

        for (const acc of accounts) {
            // in loop delete like below
            await this.qnatkControllerService.executeAction<UserDTO>(
                'Account',
                'delete',
                { id: acc.id },
                previousData.user,
                false,
                transaction,
            );
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
