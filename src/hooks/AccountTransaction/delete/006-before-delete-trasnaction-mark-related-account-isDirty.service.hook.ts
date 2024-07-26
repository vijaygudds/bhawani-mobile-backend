import { Injectable } from '@nestjs/common';
import {
    AfterHookParams,
    AfterHookParamsWithFiles,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import PendingLoanAccount from 'src/models/Accounts/Loan/PendingLoanAccount';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountTransaction } from 'src/models/AccountTransaction';

@Injectable()
export class AfterDeleteTransactionMarkIsDirtyRelatedAccount extends BaseHook {
    constructor(
        @InjectModel(Account)
        private relatedAccountModel: typeof Account,
        @InjectModel(AccountTransaction)
        private trModel: typeof AccountTransaction,
    ) {
        super();
    }
    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        if (!previousData.data.transaction_id) return previousData;
        const transactionModel = await this.trModel.findOne({
            where: { id: previousData.data.transaction_id },
            transaction,
        });

        const relatedAccount = await this.relatedAccountModel.update(
            {
                is_dirty: true,
                updated_at: previousData.user.workingDate,
            },
            { where: { id: transactionModel.reference_id }, transaction },
        );

        console.log('relatedAccount', relatedAccount);
        // throw new Error('transactionModel.reference');

        return previousData;
    }
}
