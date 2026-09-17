import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { CASH_ACCOUNT, SPACE, TRA_BANK_WITHDRAWAL } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultAccountWithDrawalDataDTO } from './default-account-withdrawal.dto';

@Injectable()
export class ValidateDefaultAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountWithDrawalDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountWithDrawalDataDTO,
            UserDTO
        >
    > {
        // console.log('previousData-bank-withdrawl => ', previousData.data);

        await this._validateData(
            previousData.data,
            DefaultAccountWithDrawalDataDTO,
        );
        if (previousData.data.isDepositWithdrawal) return previousData;
        // throw new Error('default bank Withdrawal');
        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        let narration =
            previousData.data.narration + SPACE + previousData.data.staff.name;
        if (!narration)
            narration =
                'Being cash Withdrawal From ' +
                SPACE +
                previousData.modelInstance.AccountNumber +
                SPACE +
                'By' +
                SPACE +
                previousData.data.staff.name;
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_BANK_WITHDRAWAL,
            ),
            previousData.user.branch_id,
            narration,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
            previousData.data.transaction_reference_type,
            previousData.data.transaction_reference,
        );
        const branchCode = previousData.user.branch.Code;
        const debitAccount =
            await this.accountService.getAccountByAccountNumber(
                branchCode + SPACE + CASH_ACCOUNT,
                transaction,
            );
        await trans.addDebitAccount(
            debitAccount.AccountNumber,
            previousData.data.Amount,
        );
        await trans.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );

        await trans.execute();
        return previousData;
    }
}
