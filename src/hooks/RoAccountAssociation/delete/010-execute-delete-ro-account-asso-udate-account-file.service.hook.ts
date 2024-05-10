import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import RoAccountAssociation from 'src/models/RoAccountAssociation';

@Injectable()
export class ExecuteUpdateRoForAccountOnAssociationDelete extends BaseHook {
    priority = 3;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(RoAccountAssociation)
        private associationModel: typeof RoAccountAssociation,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Account>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParams<any>> {
        console.log('account ro ', previousData.modelInstance);
        // throw new Error('association association delete');
        const associatedAccount = await this.accountModel.findOne({
            where: {
                mo_id: previousData.data.mo_id,
                id: previousData.data.account_id,
            },
            transaction,
        });
        if (associatedAccount) {
            associatedAccount.mo_id = 0;
            await associatedAccount.save({ transaction });
        }

        const associatedData = await this.associationModel.findOne({
            where: { id: previousData.data.mo_id },
            transaction,
        });
        if (associatedData) {
            await associatedData.destroy({ transaction });
        }
        // throw new Error('account ro ');
        return previousData;
    }
}
