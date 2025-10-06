import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import { SPACE } from 'src/dto/constants';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Account from 'src/models/Account';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class BeforeCheckAccountIsLockValidate extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            SavingAccount,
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
        // if (previousData.data.debit_account.scheme_type != 'SavingAndCurrent') {
        //     return previousData;
        // }
        // console.log('Locking check and validate', previousData.modelInstance);
        // throw new Error('Lock check');
        // throw new Error(previousData.data.debit_account.scheme_type);

        if (
            previousData.modelInstance.LockingStatus === true &&
            previousData.modelInstance.locking_type === 'InOperative'
        ) {
            throw new ValidationException({
                deposit_in_account: [
                    'Account is Locked And InOperative. Please unlock first, then make a transaction.',
                ],
            });
        }
        // throw new Error('test');
        return previousData;
        // transactions: accountTransactions,
    }
}
