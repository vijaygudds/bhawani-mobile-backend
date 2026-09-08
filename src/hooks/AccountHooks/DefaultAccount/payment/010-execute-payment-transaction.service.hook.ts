import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { HelperService } from '../../../../helper/helper.service';
import { TRA_PAYMENT_VOUCHER } from 'src/dto/constants';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';

@Injectable()
export class CreateDefaultAccountPaymentTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private trModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<DefaultAccount, any, UserDTO>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteParams<DefaultAccount, any, UserDTO>> {
        // console.log('previousData.data.gstEntry  ===  ', previousData.data);
        if (typeof previousData.data === 'string') {
            previousData.data = JSON.parse(previousData.data);
        }

        // deposit_account bhi stringified JSON hai — isko bhi parse karo
        if (typeof previousData.data.deposit_account === 'string') {
            previousData.data.deposit_account = JSON.parse(
                previousData.data.deposit_account,
            );
        }

        previousData.data.Amount = Number(previousData.data.Amount);
        previousData.data.gstEntry = Number(previousData.data.gstEntry);
        previousData.data.id = Number(previousData.data.id);
        console.log(
            'previousData.data=> Interest Posting =>',
            previousData.data,
        );
        // throw new Error('Payment Transaction');

        const narration = previousData.data.narration
            ? previousData.data.narration
            : `Being Amount payment to ${previousData.modelInstance.AccountNumber}`;

        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PAYMENT_VOUCHER,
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
        // const debitAccount =
        //     await this.accountService.getAccountByAccountNumber(
        //         previousData.user.branch.Code + CASH_ACCOUNT,
        //         transaction,
        //     );
        await trans.addCreditAccount(
            previousData.data.deposit_account.AccountNumber,
            previousData.data.Amount,
        );
        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );
        previousData.data.transaction_uuid = trans.uuid;
        console.log('Interest Posting', previousData.data.transaction_uuid);
        previousData.data.transaction_id = await trans.execute();

        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
