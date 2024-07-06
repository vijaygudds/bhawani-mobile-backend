import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import AccountGuarantors from 'src/models/AccountGuarantor';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteRemoveGuarantorFromAccountHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountGuarantors)
        private guarantorModel: typeof AccountGuarantors,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<AccountGuarantors>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        // throw new Error('delete anget guarantor');
        const association = await this.guarantorModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        if (association) await association.destroy({ transaction });
        {
        }
        return previousData;
    }
}
