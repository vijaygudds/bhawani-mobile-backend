import { Injectable } from '@nestjs/common';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Member } from 'src/models/Member';
import { InjectModel } from '@nestjs/sequelize';
import AccountDocuments from 'src/models/AccountDocuments';

@Injectable()
export class ExecuteMemberMarkDefaulterOrNormalHook extends BaseHook {
    constructor(
        @InjectModel(AccountDocuments)
        private docModel: typeof AccountDocuments,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Member>,
        transaction: Transaction,
    ): Promise<any> {
        previousData.modelInstance.is_defaulter =
            !previousData.modelInstance.is_defaulter;
        console.log(
            'previousData.data.defaulter_status',
            previousData.data.defaulter_status,
        );
        if (!previousData.data.defaulter_status) {
            previousData.data.defaulter_status = '';
        } else {
            previousData.modelInstance.defaulter_status =
                previousData.data.defaulter_status;
        }
        await previousData.modelInstance.save({ transaction });

        await this.docModel.update(
            {
                Description: previousData.data.defaulter_status,
                submitted_on: previousData.user.workingDate,
            },
            {
                where: {
                    member_id: previousData.modelInstance.id,
                    documents_id: 21,
                },
                transaction,
            },
        );

        await this.docModel.update(
            {
                Description: previousData.data.description,
                submitted_on: previousData.user.workingDate,
            },
            {
                where: {
                    member_id: previousData.modelInstance.id,
                    documents_id: 15,
                },
                transaction,
            },
        );
        return previousData;
    }
}
