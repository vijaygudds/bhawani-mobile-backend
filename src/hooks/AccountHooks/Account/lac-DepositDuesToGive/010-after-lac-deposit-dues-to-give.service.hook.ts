import { Injectable } from '@nestjs/common';
// import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { FindOptions, Transaction } from 'sequelize';
import { ILACAfter } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniQnatkService } from '../../../../bhawani-qnatk.service';
import { AccountService } from 'src/account/account.service';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class LACDepositDuesToGiveAddSums extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private qnatkService: BhawaniQnatkService,
    ) {
        super();
    }

    async execute(
        previousData: ILACAfter<Account>,
        transaction: Transaction,
    ): Promise<any> {
        // console.log(
        //     'previousData after Common Hook IN Accounts  ====> ',
        //     previousData.rows,
        // );
        // const accountData = previousData.rows.map((account) => account.dataValues;
        // const maturity_date = new MyDate(
        //     (previousData.fetchOptions.where as any).maturity_date,
        // ).addDays;
        console.log('previousData.fetchOptions.where', previousData);
        for (const account of previousData.rows) {
            account.dataValues['paidPremium'] =
                await this.accountService.getPaidPremiumsCount(
                    account,
                    (previousData.fetchOptions.where as any).maturity_date.$lt,
                    transaction,
                );
            account.dataValues['duePremium'] =
                await this.accountService.getDuePremiumsCount(
                    account,
                    (previousData.fetchOptions.where as any).maturity_date.$lt,
                );
            const loanAgainstAccounts = await this.accountModel.findAll({
                where: {
                    LoanAgainstAccount_id: account.dataValues['id'],
                    ActiveStatus: account.dataValues['ActiveStatus'],
                },
                transaction,
            });

            const loanAgainstAccountNumbers = loanAgainstAccounts
                .map((loanAccount) => loanAccount.dataValues['AccountNumber'])
                .join(', ');

            account.dataValues['loanAgainstAccount'] =
                loanAgainstAccountNumbers;
        }

        return previousData;
    }
}
