import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes, Transaction, where } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ActionExecuteParams, ILACExecute } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import Staff from 'src/models/Staff';
import Premium from 'src/models/Premium';
import { Op } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import {
    TRA_INTEREST_POSTING_IN_LOAN,
    TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_PENALTY_AMOUNT_RECEIVED,
} from 'src/dto/constants';
import AccountGuarantors from 'src/models/AccountGuarantor';
import Document from 'src/models/Document';
import AccountDocuments from 'src/models/AccountDocuments';
import { LegalAccountInfo } from 'src/models/Legal/LegalAccountInfo';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { TransactionService } from 'src/transaction/transaction.service';
import { Dealer } from 'src/models/Dealer';
import Branch from 'src/models/Branch';
import { MyDate } from 'src/helper/my-date';
import Closing from 'src/models/Closing';
import { promises } from 'dns';
import Agent from 'src/models/Agent';
import { first, of } from 'rxjs';
import e from 'express';
import { LegalCase } from 'src/models/Legal/LegalCase';
import { HelperService } from 'src/helper/helper.service';

@Injectable()
export class AccountForPrint extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Premium) private premiumModel: typeof Premium,

        private accountService: AccountService,
        private helperService: HelperService,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('previousData.fetchOptions===>', previousData.data);
        // const AccountNumbers = (previousData.fetchOptions.where as any)
        // .selectedAccounts;
        if (typeof previousData.data.accountArray !== 'string') {
            console.error(
                'accountArray is not a string:',
                JSON.stringify(previousData.data.accountArray),
            );
            return previousData;
        }
        const accountNumbers: string[] =
            previousData.data.accountArray.split(',');
        console.log('accountNumbers===>', accountNumbers);
        // throw new Error('accountNumbers');
        const accounts = await this.accountModel.findAll({
            attributes: ['id', 'AccountNumber', 'scheme_json'],
            where: {
                AccountNumber: { [Op.in]: accountNumbers }, // Use the array of account numbers here
            },
        });
        console.log(accounts);

        // const accountsJson = [];
        for (const account of accounts) {
            const correctPremium = await this.premiumModel.findOne({
                where: {
                    account_id: account.id,
                    // PaidOn: { [Op.ne]: null },
                    // Paid: {
                    //     [Op.ne]: 0,
                    // },
                },
                order: [['DueDate', 'ASC']],
            });
            console.log('premium===>', correctPremium);
            const applicableDate = new MyDate(correctPremium.DueDate);
            const premiums = await this.premiumModel.findAll({
                where: {
                    account_id: account.id,
                    DueDate: { [Op.ne]: correctPremium.DueDate },
                    // Paid: 0,
                },
                // order: [['DueDate', 'ASC']],
                // limit: 1,
            });
            console.log('premium===>', premiums);
            const dayOfMonth = new Date(correctPremium.DueDate);
            const applicableDateDay = dayOfMonth.getDate();

            console.log('applicableDate', applicableDate);
            // console.log(
            //     'Full Year applicableDate',
            //     applicableDate.getFullYear(),
            // );
            // console.log('Month applicableDate', applicableDate.getMonth() + 1);
            // console.log('dayOfMonth', dayOfMonth);
            // console.log('applicableDateDay user date', applicableDateDay);

            let emiStartDate = this.helperService.dateSystem(
                new Date(
                    applicableDate.getFullYear(),
                    applicableDate.getMonth(),
                    applicableDateDay,
                ),
            );
            const premiumMode = account.scheme_json.PremiumMode as string;
            const NumberOfPremiums = premiums.length;
            console.log('NumberOfPremiums', NumberOfPremiums);
            console.log('premium mode', premiumMode);
            for (const premium of premiums) {
                emiStartDate = this.helperService.addPremiumModeInterval(
                    emiStartDate,
                    premiumMode,
                    applicableDateDay,
                );
                console.log('emiStartDate', emiStartDate);
                await premium.update(
                    {
                        DueDate: emiStartDate.toString(),
                    },
                    {
                        transaction,
                    },
                );
            }
        }
        // for (let i = 1; i <= NumberOfPremiums; i++) {
        //     if (i > 1) {
        //     }
        // }
    }
}
