import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import { Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Premium from 'src/models/Premium';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';

@Injectable()
export class CheckDepositAmountIsEqualORMultipleEmiAmountInDDSAccountData extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Premium)
        private premiumModel: typeof Premium,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            DDSAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        if (typeof previousData.data.debit_account === 'string') {
            previousData.data.debit_account = JSON.parse(
                previousData.data.debit_account,
            );
        }
        previousData.data = await this._validateData(
            previousData.data,
            AccountDepositDataDTO,
        );
        console.log('previousData.data', previousData);
        const depositAmount = previousData.data.Amount;
        const premium = await this.premiumModel.findOne({
            where: {
                account_id: previousData.modelInstance.id,
            },
            transaction,
        });
        //covert Premium Amount into perDay on DDS
        const perDayPremium = premium.Amount / 30;
        console.log('perDayPremium', perDayPremium);
        // Check if depositAmount is less than premium.amount
        if (depositAmount < perDayPremium) {
            throw new ValidationException({
                deposit_in_account: [
                    'Can`t Deposit Amount is less than premium amount.',
                ],
            });
        }
        // Check if depositAmount is not a multiple of premium.amount
        if (depositAmount % perDayPremium !== 0) {
            throw new ValidationException({
                deposit_in_account: [
                    'Deposit amount is not a multiple of premium amount.',
                ],
            });
        }
        // throw new Error('previousData.data');
        return previousData;
        // transactions: accountTransactions,
    }
}
