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

        const MemberDefaultStatus = await this.docModel.findOne({
            where: {
                member_id: previousData.modelInstance.id,
                documents_id: 21,
            },
            order: [['id', 'DESC']],
            limit: 1,
            transaction,
        });

        if (MemberDefaultStatus) {
            if (previousData.data.defaulter_status !== '') {
                await MemberDefaultStatus.update(
                    {
                        Description: previousData.data.defaulter_status,
                        submitted_on: previousData.user.workingDate,
                    },
                    { transaction },
                );
            }
        } else {
            await this.docModel.create(
                {
                    Description: previousData.data.defaulter_status,
                    submitted_on: previousData.user.workingDate,
                    documents_id: 21,
                    member_id: previousData.modelInstance.id,
                },
                { transaction },
            );
        }
        console.log('defaultStatus', MemberDefaultStatus);

        const defaultInAccount = await this.docModel.findOne({
            where: {
                member_id: previousData.modelInstance.id,
                documents_id: 15,
            },
            order: [['id', 'DESC']],
            limit: 1,
            transaction,
        });
        console.log(
            'previousData.data.description',
            previousData.data.description,
        );
        if (defaultInAccount) {
            if (previousData.data.description !== '') {
                await defaultInAccount.update(
                    {
                        Description: previousData.data.description,
                        submitted_on: previousData.user.workingDate,
                    },
                    { transaction },
                );
            }
        } else {
            await this.docModel.create(
                {
                    Description: previousData.data.description,
                    submitted_on: previousData.user.workingDate,
                    member_id: previousData.modelInstance.id,
                    documents_id: 15,
                },
                { transaction },
            );
        }

        console.log('defaultInAccount', defaultInAccount);
        return previousData;
    }
}
