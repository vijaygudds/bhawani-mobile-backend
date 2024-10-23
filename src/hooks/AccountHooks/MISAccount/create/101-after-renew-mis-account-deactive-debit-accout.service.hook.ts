import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { AfterHookParams, AfterHookParamsWithFiles } from 'src/qnatk/src';
import { SmsService } from 'src/sms/sms.service';
import Account from 'src/models/Account';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class AfterRenewAccountToCreateMISThenDeActivateDebitSideAccount extends BaseHook {
    priority = 3;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Account>,
        transaction: Transaction,
    ): Promise<AfterHookParams<any>> {
        console.log('previousData Renew Account MIS', previousData);
        if (previousData.data.new_or_renew === 'ReNew') {
            // throw new Error('Renew Account');
            const debitAccount = await this.accountService.getAccountById(
                previousData.data.debit_account_id,
                transaction,
            );
            console.log(
                'debitAccount Renew Account FD',
                debitAccount.AccountNumber,
            );
            if (debitAccount) {
                debitAccount.ActiveStatus = false;
                await debitAccount.save({ transaction });
            }
        }
        // throw new Error('jflskdfjslfj');

        return previousData;
    }
}
