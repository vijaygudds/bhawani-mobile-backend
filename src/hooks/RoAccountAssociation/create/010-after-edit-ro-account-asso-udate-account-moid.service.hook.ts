import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Ro from 'src/models/Ro';

@Injectable()
export class UpdateRoForAccountOnAssociationCreate extends BaseHook {
    priority = 3;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(Ro)
        private roModel: typeof Ro,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Account>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParams<any>> {
        console.log('account ro ', previousData.data);
        // if (previousData.data._to_date !== null) {
        const account = await this.accountModel.findOne({
            where: {
                id: previousData.data.account_id,
                ActiveStatus: true,
                // mo_id: previousData.data.mo_id,
                mo_id: {
                    [Op.and]: [
                        { [Op.ne]: null }, // mo_id is null
                        { [Op.ne]: 0 }, // mo_id is 0
                    ],
                },
            },
            transaction,
        });

        if (account) {
            const ro = await this.roModel.findOne({
                where: {
                    id: account.mo_id,
                },
                transaction,
            });
            throw new ValidationException({
                account_id: [
                    `Cannot Association this account to ro.`,
                    `this account already associate with Ro = ${ro?.name}`,
                ],
            });
        } else {
            const updateAccount = await this.accountModel.findOne({
                where: { id: previousData.data.account_id },
                transaction,
            });
            if (updateAccount) {
                updateAccount.mo_id = previousData.data.mo_id;
                await updateAccount.save({ transaction });
                console.log('account ro updated');
            }
        }

        // throw new Error('account ro ');
        return previousData;
    }
}
