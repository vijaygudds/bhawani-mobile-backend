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

@Injectable()
export class UpdateRoForAccountOnAssociationEdit extends BaseHook {
    priority = 3;

    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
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
        // throw new Error('account ro ');
        return previousData;
    }
}
