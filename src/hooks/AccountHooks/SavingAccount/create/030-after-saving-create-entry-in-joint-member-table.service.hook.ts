import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';
import JointMember from 'src/models/JointMember';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { SavingAccountCreateDataDTO } from './saving-account-create.dto';

@Injectable()
export class DoEntryInJoinMemerTableOnSavingAccountCreate extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(JointMember)
        private jointMemberModel: typeof JointMember,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            SavingAccount,
            SavingAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        previousData.data = await this._validateData(
            previousData.data,
            SavingAccountCreateDataDTO,
        );
        try {
            console.log(
                'Entering Joint Member data => ',
                previousData.data.joint_members,
            );
            // throw new Error(previousData.data.joint_members);

            for (const jointMember of previousData.data.joint_members) {
                if (!jointMember) continue;
                await this.jointMemberModel.create(
                    {
                        account_id: previousData.modelInstance.id,
                        member_id: jointMember.id,
                    },
                    {
                        transaction,
                    },
                );
            }
        } catch (error) {
            throw error;
        }
        return previousData;
    }
}
