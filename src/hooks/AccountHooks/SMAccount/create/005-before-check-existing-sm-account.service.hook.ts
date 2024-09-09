import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { SMAccountDataDTO } from './sm-account-create.dto';
import { InjectModel } from '@nestjs/sequelize';
import Account from '../../../../models/Account';
import { BeforeHookParamsWithFiles } from 'src/qnatk/src';
import { ValidationException } from '../../../../qnatk/src/Exceptions/ValidationException';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

@Injectable()
export class CheckExistingSMAccount extends BaseHook {
    priority = 1;

    constructor(@InjectModel(Account) private accountModel: typeof Account) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<SMAccountDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<SMAccountDataDTO>> {
        // await this._validateData(previousData.data, SMAccountDataDTO);
        const existing_sm_account = await this.accountModel.findOne({
            where: {
                account_type: 'SM',
                ActiveStatus: true,
                member_id: previousData.data.member_id,
            },
            transaction,
        });

        if (existing_sm_account) {
            throw new ValidationException({
                member_id: [
                    'SM Account already exists for this member: ' +
                        existing_sm_account.AccountNumber,
                ],
            });
        }

        return previousData;
    }
}
