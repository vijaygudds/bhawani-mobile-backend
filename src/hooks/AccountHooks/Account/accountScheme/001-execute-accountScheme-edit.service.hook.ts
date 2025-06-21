import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { HookNames } from 'src/dto/Hooks';
import Account from 'src/models/Account';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class UpdateAccountSchemeSeparately extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(AccountTransactionRow)
        private trModel: typeof AccountTransactionRow,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: any,
    ): Promise<any> {
        console.log('Lock And Unlock Hook');
        // console.log('Mark  Allow Login or NOt', previousData.data);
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
                balance_sheet_id:
                    previousData.data.balance_sheet_id ||
                    currentSchemeJson.balance_sheet_id,
                balance_sheet_name:
                    previousData.data.balance_sheet_name ||
                    currentSchemeJson.balance_sheet_name,
            };

            // console.log(
            //     'previousData.data.balance_sheet_id',
            //     previousData.data.balance_sheet_id,
            // );
            // console.log(
            //     'previousData.data.scheme_json.balance_sheet_id',
            //     previousData.data.scheme_json.balance_sheet_id,
            // );
            if (
                previousData.data.balance_sheet_id !==
                previousData.data.scheme_json.balance_sheet_id
            ) {
                // throw new Error('match nhi hai ');
                const rowData = await this.trModel.findAll({
                    where: { account_id: updateAccount.id },
                    transaction,
                });
                if (rowData && rowData.length > 0) {
                    for (const row of rowData) {
                        console.log('Processing deleted row:', row.id);
                        row.balance_sheet_id =
                            previousData.data.balance_sheet_id;
                        await row.save({ transaction });
                    }
                }
            }
            await updateAccount.save({ transaction });
            // throw new Error('test');
            return previousData;
        }
    }
}
