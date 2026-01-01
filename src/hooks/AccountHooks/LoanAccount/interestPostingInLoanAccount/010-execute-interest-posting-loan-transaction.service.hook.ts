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
import { SPACE, TRA_INTEREST_POSTING_IN_LOAN } from 'src/dto/constants';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class CreateLoanAccountInterestPostingTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<LoanAccount, any, UserDTO>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteParams<LoanAccount, any, UserDTO>> {
        console.log(
            'previousData.data=> Interest Posting =>',
            previousData.modelInstance,
        );
        // UDR Interest Received On BCCS 30 MONTH 12%
        const schemeName = previousData.modelInstance.scheme_name;
        const branchCode = previousData.user.branch.Code;

        const creditAccount =
            await this.accountService.getAccountByAccountNumber(
                `${branchCode} Interest Received on ${schemeName}`,
                transaction,
            );
        if (!creditAccount) {
            throw new ValidationException({
                CreditAccount: [
                    'Interest Posting Account Not Found ' +
                        creditAccount.AccountNumber,
                ],
            });
        }
        console.log('creditAccount =>', creditAccount);
        const narration = `Interest posting in Loan Account ${previousData.modelInstance.AccountNumber}`;

        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_INTEREST_POSTING_IN_LOAN,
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
            creditAccount.AccountNumber,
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
