import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { SPACE, TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';

@Injectable()
export class ValidateLoanAccountDataAndCreateOtherAmountTransaction extends BaseHook {
    priority = 2;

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
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountDepositDataDTO, UserDTO>
    > {
        const narration = previousData.data.narration
            ? previousData.data.narration
            : TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT +
              SPACE +
              previousData.modelInstance.AccountNumber;
        const trans = this.transactionService.createNewTransaction(
            94,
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
        await trans.addDebitAccount(
            previousData.data.debit_account.AccountNumber,
            previousData.data.Amount,
        );
        await trans.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );
        previousData.data.transaction_uuid = trans.uuid;
        console.log('OtherAMount UUID', previousData.data.transaction_uuid);
        previousData.data.transaction_id = await trans.execute();
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
