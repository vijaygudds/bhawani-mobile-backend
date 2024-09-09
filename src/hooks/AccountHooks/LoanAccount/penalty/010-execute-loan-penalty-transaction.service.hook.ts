import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountPenaltyDataDTO } from '../../account-penalty.dto';

@Injectable()
export class CreatePenaltyTransactionOnLoanAccount extends BaseHook {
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
            LoanAccount,
            AccountPenaltyDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountPenaltyDataDTO, UserDTO>
    > {
        await this._validateData(previousData.data, AccountPenaltyDataDTO);
        console.log('penalty => previousData => ', previousData);
        await this.accountService.penalty(
            previousData.data.Amount,
            previousData.data.narration,
            previousData.modelInstance,
            previousData.data.debit_account.AccountNumber,
            previousData.user,
            transaction,
            previousData.data.transaction_reference_type,
            previousData.data.transaction_reference,
        );
        return previousData;
    }
}
