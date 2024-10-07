import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import AccountDocuments from 'src/models/AccountDocuments';
import JointMember from 'src/models/JointMember';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeleteJointMemberEntryRelatedEntityHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(JointMember)
        private joinMemberModel: typeof JointMember,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<JointMember>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        // throw new Error('delete jointMember');
        const deleteJointMember = await this.joinMemberModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        await deleteJointMember.destroy({ transaction });
        return previousData;
    }
}
