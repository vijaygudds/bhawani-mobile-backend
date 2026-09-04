import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import CurrentAccount from 'src/models/Accounts/Current/CurrentAccount';

@Injectable()
export class ValidateCurrentAccountDataAndCreateDepositTransaction extends BaseHook {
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
            CurrentAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<CurrentAccount, AccountDepositDataDTO, UserDTO>
    > {
        if (previousData.data.TransferMode > 0) {
            console.log('previousData-deposit => ', previousData.data);
            await this._validateData(previousData.data, AccountDepositDataDTO);
            // console.log(
            //     'previousModelInstance-deposit => ',
            //     previousData.modelInstance,
            // );
            const trans = this.transactionService.createNewTransaction(
                4,
                previousData.user.branch_id,
                TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT,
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
                previousData.data.debit_account.AccountNumber,
                previousData.data.Amount,
            );
            await trans.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                previousData.data.Amount,
            );

            await trans.execute();
        }
        return previousData;
    }
}
