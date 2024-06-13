import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import AccountDocuments from 'src/models/AccountDocuments';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeleteDocuementRelatedEntityHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountDocuments)
        private documentModel: typeof AccountDocuments,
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
        const deleteDocument = await this.documentModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        await deleteDocument.destroy({ transaction });
        return previousData;
    }
}
