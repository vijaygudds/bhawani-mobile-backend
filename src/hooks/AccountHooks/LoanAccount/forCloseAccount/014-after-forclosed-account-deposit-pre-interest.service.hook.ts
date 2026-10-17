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
    TRA_JV_ENTRY,
    TRA_PRECLOSER_INTEREST,
    TRA_PRECLOSER_INTEREST_RECEIVED,
} from 'src/dto/constants';

@Injectable()
export class AfterForClosedAccountSubmitForCloseAmount extends BaseHook {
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
        const forCloseCharge = previousData.data.forCloseCharge;
        console.log('forCloseChargevlvjldkfj', forCloseCharge);
        // throw new Error('forclose charge');
        if (!forCloseCharge) return previousData;

        let debitAccount = null;
        let narration = '';
        // if (previousData.data.forCloseAccount?.time_over_interest) {
        // narration = `Time Over Charge Received in ${previousData.modelInstance.AccountNumber}`;
        // debitAccount = await this.accountService.getAccountByAccountNumber(
        //     previousData.user.branch.Code +
        //         ' Time Over Charge On ' +
        //         previousData.modelInstance.scheme_name,
        //     transaction,
        // );
        let branchCode = previousData.user.branch?.Code;
        if (!branchCode)
            branchCode = (await previousData.modelInstance.$get('branch')).Code;
        // } else {
        narration = `PreCloser Interest Received in ${previousData.modelInstance.AccountNumber}`;
        debitAccount = await this.accountService.getAccountByAccountNumber(
            branchCode +
                ' Interest Received On ' +
                previousData.modelInstance.scheme_name,
            transaction,
        );
        // console.log('debitAccount', debitAccount);
        // throw new Error('vklsdjfl');
        // }
        /* DR in Model Instance Account  */
        const bdrBalance = previousData.modelInstance.CurrentBalanceDr;
        const bcrBalance = previousData.modelInstance.CurrentBalanceCr;
        const bbalance = bdrBalance - bcrBalance;
        console.log('before precloser Submit');
        console.log('drBalance  ', bdrBalance);
        console.log('crBalance  ', bcrBalance);
        console.log('balance  ', bbalance);
        const transDr = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PRECLOSER_INTEREST,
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
            forCloseCharge,
        );
        await transDr.addCreditAccount(
            debitAccount.AccountNumber,
            forCloseCharge,
        );
        console.log('Forclose charge uuid before', previousData.data.uuid);
        previousData.data.transaction_uuid = transDr.uuid;
        console.log('Forclose charge uuid after', previousData.data.uuid);
        previousData.data.transaction_id = await transDr.execute();
        await previousData.modelInstance.reload({ transaction });
        const drBalance = previousData.modelInstance.CurrentBalanceDr;
        const crBalance = previousData.modelInstance.CurrentBalanceCr;
        const balance = drBalance - crBalance;
        console.log('after precloser Submit');
        console.log('drBalance  ', drBalance);
        console.log('crBalance  ', crBalance);
        console.log('balance  ', balance);
        // /* CR in Model Instance Account  */
        const transCr = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PRECLOSER_INTEREST_RECEIVED,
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
            forCloseCharge,
        );
        await transCr.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            forCloseCharge,
        );
        previousData.data.transaction_uuid = transCr.uuid;
        previousData.data.transaction_id = await transCr.execute();
        await previousData.modelInstance.reload({ transaction });
        // throw new Error('Discount');
        return previousData;
    }
}
