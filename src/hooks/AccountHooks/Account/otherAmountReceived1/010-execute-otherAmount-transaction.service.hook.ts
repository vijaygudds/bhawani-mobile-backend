import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams, AfterActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';
import { OtherAmountReceivedAccountTransactionDataDTO } from './otherAmount-accounts-trasnaction-dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class ExecuteOtherAmountTransitionForAccountHook extends BaseHook {
    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: AfterActionExecuteParams<
            Account,
            OtherAmountReceivedAccountTransactionDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<any> {
        const trans = this.transactionService.createNewTransaction(
            // previousData.data.transaction_type_id,
            94,
            previousData.user.branch_id,
            previousData.data.narration,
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

        previousData.data.transaction_uuid = trans.uuid;
        previousData.data.transaction_id = await trans.execute();
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
