import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { HookNames } from 'src/dto/Hooks';
import Account from 'src/models/Account';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class UpdateAccountSchemeSeparately extends BaseHook {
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
        console.log('model', previousData.modelInstance);
        const updateAccount = previousData.modelInstance;
        if (updateAccount) {
            // Get the current scheme_json
            const currentSchemeJson = updateAccount.scheme_json || {};

            // Update the specific fields in scheme_json
            updateAccount.scheme_json = {
                ...currentSchemeJson,
                percent_loan_on_deposit:
                    previousData.data.percent_loan_on_deposit ||
                    currentSchemeJson.percent_loan_on_deposit,
                no_loan_on_deposit_till:
                    previousData.data.no_loan_on_deposit_till ||
                    currentSchemeJson.no_loan_on_deposit_till,
                pre_mature_interests:
                    previousData.data.pre_mature_interests ||
                    currentSchemeJson.pre_mature_interests,
                SchemeGroup:
                    previousData.data.SchemeGroup ||
                    currentSchemeJson.SchemeGroup,
            };

            await updateAccount.save({ transaction });
        }

        return previousData;
    }
}
