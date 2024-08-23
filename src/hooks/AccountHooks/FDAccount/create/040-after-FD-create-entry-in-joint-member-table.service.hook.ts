import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';
import JointMember from 'src/models/JointMember';
import { FDAccountCreateDataDTO } from './FD-account-create.dto';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';

@Injectable()
export class DoEntryInJoinMemerTableOnFDAccountCreate extends BaseHook {
    priority = 2;

    constructor(
        @InjectModel(JointMember)
        private jointMemberModel: typeof JointMember,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            FDAccount,
            FDAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        previousData.data = await this._validateData(
            previousData.data,
            FDAccountCreateDataDTO,
        );
        try {
            console.log(
                'Entering Joint Member data => ',
                previousData.data.joint_members,
            );
            // throw new Error(previousData.data.joint_members);

            for (const jointMember of previousData.data.joint_members) {
                console.log('enter in jointMember dfdfdff---', jointMember);
                if (!jointMember) continue;
                console.log('mila jointMember dfdfdff---', jointMember);
                const jointMembers = await this.jointMemberModel.create(
                    {
                        account_id: previousData.modelInstance.id,
                        member_id: jointMember.id ?? jointMember,
                    },
                    {
                        transaction,
                    },
                );
                console.log('create jointMember dfdfdff---', jointMembers);
            }
        } catch (error) {
            throw new Error(error);
        }
        return previousData;
    }
}
