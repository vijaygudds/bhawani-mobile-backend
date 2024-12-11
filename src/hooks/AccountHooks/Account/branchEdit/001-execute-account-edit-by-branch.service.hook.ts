import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { HookNames } from 'src/dto/Hooks';
import Account from 'src/models/Account';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteBranchLevelAccountEdit extends BaseHook {
    priority = 1;
    constructor(@InjectModel(Account) private accountModel: typeof Account) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: any,
    ): Promise<any> {
        console.log('Lock And Unlock Hook');
        console.log('Mark  Allow Login or NOt', previousData.data);

        const account = await this.accountModel.findOne({
            where: { id: previousData.data.account_id.id },
        });
        if (account) {
            // Explicitly handle MinorNomineeParentName
            if (previousData.data.MinorNomineeParentName !== undefined) {
                account.MinorNomineeParentName =
                    previousData.data.MinorNomineeParentName;
            }
            // Dynamic field update
            const fieldsToUpdate = [
                'MinorNomineeParentName',
                'RelationWithNominee',
                'NomineeAge',
                'Nominee',
            ];

            fieldsToUpdate.forEach((field) => {
                if (previousData.data[field] !== undefined) {
                    console.log(`Updating ${field}:`, previousData.data[field]);
                    account[field] = previousData.data[field];
                }
            });

            // Save the updated account
            await account.save({ transaction });
        }
        // throw new Error('Branch Edit');

        return previousData;
    }
}
