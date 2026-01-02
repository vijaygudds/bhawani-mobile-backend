import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { AccountForCloseDataDTO } from '../../account-forclose.dto';
import { TRA_JV_ENTRY, TRA_OTHER_AMOUNT } from 'src/dto/constants';

@Injectable()
export class AfterForClosedAccountSubmitRemainingOtherAmount extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteParams<LoanAccount>> {
        console.log(
            'remaining Other Amount',
            previousData.data.remaining_other_amount,
        );
        const drBalance = previousData.modelInstance.CurrentBalanceDr;
        const crBalance = previousData.modelInstance.CurrentBalanceCr;
        const balance = drBalance - crBalance;
        console.log('after other amount Submit');
        console.log('drBalance  ', drBalance);
        console.log('crBalance  ', crBalance);
        console.log('balance  ', balance);
        const remainingOtherAmount = previousData.data.remaining_other_amount;
        if (!remainingOtherAmount) return previousData;
        const narration = `OtherCharge Amount Received in ${previousData.modelInstance.AccountNumber}`;
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_OTHER_AMOUNT,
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
            previousData.data.transaction_uuid,
        );
        // const debitAccount =
        //     await this.accountService.getAccountByAccountNumber(
        //         previousData.user.branch.Code + CASH_ACCOUNT,
        //         transaction,
        //     );
        await trans.addDebitAccount(
            previousData.data.debit_account.AccountNumber,
            remainingOtherAmount,
        );
        await trans.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            remainingOtherAmount,
        );
        previousData.data.transaction_uuid = trans.uuid;
        previousData.data.transaction_id = await trans.execute();
        await previousData.modelInstance.reload({ transaction });

        // throw new Error('remaining other Amount');
        return previousData;
    }
}
