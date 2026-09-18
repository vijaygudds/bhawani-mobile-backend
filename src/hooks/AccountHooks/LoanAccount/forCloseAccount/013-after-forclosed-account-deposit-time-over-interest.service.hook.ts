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
import { TRA_JV_ENTRY, TRA_TIMEOVER_INTEREST } from 'src/dto/constants';

@Injectable()
export class AfterForClosedAccountSubmitTimeOverInterestAmount extends BaseHook {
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
        console.log('Time Over', previousData.data.time_over_interest);
        const timeOverAmount = previousData.data.time_over_interest;
        if (!timeOverAmount) return previousData;

        let debitAccount = null;
        let narration = '';
        // let branchCode = previousData.user.branch?.Code;
        // if (!branchCode)
        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;
        // if (previousData.data.forCloseAccount?.time_over_interest) {
        narration = `Time Over Charge Received in ${previousData.modelInstance.AccountNumber}`;
        debitAccount = await this.accountService.getAccountByAccountNumber(
            branchCode +
                ' Time Over Interest On ' +
                previousData.modelInstance.scheme_name,
            transaction,
        );
        // } else {
        //     narration = `PreCloser Charge Received in ${previousData.modelInstance.AccountNumber}`;
        //     debitAccount = await this.accountService.getAccountByAccountNumber(
        //         previousData.user.branch.Code +
        //             ' Interest Received On ' +
        //             previousData.modelInstance.scheme_name,
        //         transaction,
        //     );
        // }
        /* DR in Model Instance Account  */
        const transDr = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_TIMEOVER_INTEREST,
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

        await transDr.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            timeOverAmount,
        );
        await transDr.addCreditAccount(
            debitAccount.AccountNumber,
            timeOverAmount,
        );
        previousData.data.transaction_uuid = transDr.uuid;
        previousData.data.transaction_id = await transDr.execute();
        await previousData.modelInstance.reload({ transaction });
        // /* CR in Model Instance Account  */
        const transCr = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_TIMEOVER_INTEREST,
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

        await transCr.addDebitAccount(
            previousData.data.debit_account.AccountNumber,
            timeOverAmount,
        );
        await transCr.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            timeOverAmount,
        );
        console.log(
            'time over.transaction_uuid',
            previousData.data.transaction_uuid,
        );
        previousData.data.transaction_uuid = transCr.uuid;
        previousData.data.transaction_id = await transCr.execute();
        await previousData.modelInstance.reload({ transaction });
        const drBalance = previousData.modelInstance.CurrentBalanceDr;
        const crBalance = previousData.modelInstance.CurrentBalanceCr;
        const balance = drBalance - crBalance;
        console.log('after time over Submit');
        console.log('drBalance  ', drBalance);
        console.log('crBalance  ', crBalance);
        console.log('balance  ', balance);
        return previousData;
    }
}
