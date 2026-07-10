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
import {
    TRA_DISCOUNT,
    TRA_INTEREST_POSTING_IN_LOAN,
    TRA_JV_ENTRY,
    TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT,
} from 'src/dto/constants';

@Injectable()
export class AfterForClosedAdjustExcessAmount extends BaseHook {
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
        const diff = previousData.data.difference;
        if (!diff) return previousData;
        console.log('diffrence', previousData.data.difference);
        // throw new Error('Difference');

        // if (!discount) return previousData;
        // console.log(
        //     'previousData.modelInstance.AccountNumber',
        //     previousData.data.debit_account,
        // );
        let branchCode = previousData.user.branch?.Code;
        if (!branchCode)
            branchCode = (await previousData.modelInstance.$get('branch')).Code;
        const creditAccount =
            await this.accountService.getAccountByAccountNumber(
                branchCode +
                    ' Interest Received On ' +
                    previousData.modelInstance.scheme_name,
                transaction,
            );
        // UDR Interest Received On BCCS TWO WHEELER LOAN 24 MONTH @ 13%
        // UDR Interest Received On BCCS TWO WHEELER LOAN 24 MONTH @ 13%
        //    UDR Interest Received On BCCS TWO WHEELER LOAN 24 MONTH @ 13%

        console.log('creditAccount', creditAccount);
        // throw new Error('diff');
        const narration = `Interest posting in Loan Account ${previousData.modelInstance.AccountNumber}`;
        if (diff > 0) {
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
                previousData.data.transaction_uuid,
            );
            // const debitAccount =
            //     await this.accountService.getAccountByAccountNumber(
            //         previousData.user.branch.Code + CASH_ACCOUNT,
            //         transaction,
            //     );
            await trans.addDebitAccount(
                previousData.modelInstance.AccountNumber,
                diff,
            );
            await trans.addCreditAccount(creditAccount.AccountNumber, diff);
            previousData.data.transaction_uuid = trans.uuid;
            console.log('Difference  uuid after', previousData.data.uuid);

            previousData.data.transaction_id = await trans.execute();
            await previousData.modelInstance.reload({ transaction });
            /* Credit VL ACCOunt */
            const creditNarration = `LoanAccountAmountDeposit ${previousData.modelInstance.AccountNumber}`;
            const transcredit = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT,
                ),
                previousData.user.branch_id,
                creditNarration,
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
            await transcredit.addDebitAccount(
                previousData.data.debit_account.AccountNumber,
                diff,
            );
            await transcredit.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                diff,
            );
            previousData.data.transaction_uuid = transcredit.uuid;
            console.log('Difference  uuid after', previousData.data.uuid);

            previousData.data.transaction_id = await transcredit.execute();
            await previousData.modelInstance.reload({ transaction });
        }

        // throw new Error('Discountcsdfd');
        return previousData;
    }
}
