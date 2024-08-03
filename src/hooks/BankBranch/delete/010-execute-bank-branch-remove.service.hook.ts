import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import AccountDocuments from 'src/models/AccountDocuments';
import Bank from 'src/models/Bank';
import BankBranch from 'src/models/BankBranch';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeleteBankHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(BankBranch)
        private branchModel: typeof BankBranch,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<AccountDocuments>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        const branch = await this.branchModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        await branch.destroy({ transaction });
        return previousData;
    }
}
