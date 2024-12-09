import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { TRA_FD_ACCOUNT_AMOUNT_WITHDRAWAL } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountWithdrawlDataDTO } from '../../account-withdrawl.dto';
import MISAccount from 'src/models/Accounts/FixedAndMis/MISAccount';

@Injectable()
export class ValidateMisAccountDataAndCreateWithdrawalTransaction extends BaseHook {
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
            MISAccount,
            AccountWithdrawlDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<MISAccount, AccountWithdrawlDataDTO, UserDTO>
    > {
        console.log('previousData-Withdrawal => ', previousData.data);
        await this._validateData(previousData.data, AccountWithdrawlDataDTO);
        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        let narration = TRA_FD_ACCOUNT_AMOUNT_WITHDRAWAL;
        if (previousData.data.narration) {
            narration = previousData.data.narration;
        }
        const trans = this.transactionService.createNewTransaction(
            25,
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
        // const debitAccount =
        //     await this.accountService.getAccountByAccountNumber(
        //         previousData.user.branch.Code + CASH_ACCOUNT,
        //         transaction,
        //     );
        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );
        await trans.addCreditAccount(
            previousData.data.credit_account.AccountNumber,
            previousData.data.Amount,
        );

        await trans.execute();
        return previousData;
    }
}
