import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';
import {
    INSURANCE_FUND_ACCOUNT,
    PROCESSING_FEE_RECEIVED,
    SPACE,
    TRA_LOAN_ACCOUNT_OPEN,
} from 'src/dto/constants';
import LoanAccount from '../../../../models/Accounts/Loan/LoanAccount';
import { UserDTO } from '../../../../dto/user-token.dto';
import Scheme from 'src/models/Scheme';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';

@Injectable()
export class CreateDefaultTransactionPendingLoanAccountOnCreate extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
        @InjectModel(Account) private accountModel: typeof Account,
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterHookParams<LoanAccount, PendingLoanAccountCreateDataDTO, UserDTO>
    > {
        previousData.data = await this.validateData(
            previousData.data,
            PendingLoanAccountCreateDataDTO,
        );

        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;

        const fromAccount = previousData.data.extra_info.loan_from_account;
        const insuranceAmount = previousData.data.extra_info.insurance_amount;
        const otherCRAmount =
            previousData.data.extra_info.other_account_cr_amount;
        let processingFees = previousData.modelInstance.scheme_json
            .ProcessingFees as number;
        const processingFeesinPercent = previousData.modelInstance.scheme_json
            .ProcessingFeesinPercent as number;
        let accountCredit = previousData.modelInstance.Amount - processingFees;
        const schemeName = previousData.data.scheme_name;

        if (processingFeesinPercent) {
            processingFees =
                (previousData.modelInstance.Amount * processingFees) / 100;
            accountCredit = previousData.modelInstance.Amount - processingFees;
        }

        const narration =
            'Loan Account Openned ' +
            SPACE +
            previousData.modelInstance.AccountNumber;

        if (previousData.data.LoanAgainstAccount_id) {
            await this.accountService.lockAccount(
                previousData.data.LoanAgainstAccount_id,
                transaction,
            );
        }
        const invoice_no = 0;
        // if(otherCRAmount){
        // 	invoice_no = this.transactionService->newInvoiceNumber(previousData.user.workingDate);
        // }

        console.log('Branch id => ', previousData.data.branch_id);
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_LOAN_ACCOUNT_OPEN,
            ),
            previousData.data.branch_id,
            narration,
            previousData.user.workingDate.toString(),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
            'cash',
            '',
            // invoice_no,
        );
        // console.log('transaction created ');
        // console.log('debit_account_id => ', previousData.data.extra_info.loan_from_account);
        const debitAccount = await this.accountService.getAccountById(
            fromAccount,
            transaction,
        );
        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );

        if (previousData.modelInstance.account_type != 'Loan Against Deposit') {
            console.log(
                'NOt Loan Agisnt Deposti',
                branchCode +
                    SPACE +
                    PROCESSING_FEE_RECEIVED +
                    SPACE +
                    schemeName,
            );
            if (processingFees)
                await trans.addCreditAccount(
                    branchCode +
                        SPACE +
                        PROCESSING_FEE_RECEIVED +
                        SPACE +
                        schemeName,
                    processingFees,
                );
            // accountCredit = accountCredit - processingFees;
        }
        console.log('processingFees', processingFees);
        if (insuranceAmount) {
            const account = await this.accountModel.findOne({
                where: {
                    branch_id: previousData.modelInstance.branch_id,
                    AccountNumber: branchCode + SPACE + INSURANCE_FUND_ACCOUNT,
                },
                limit: 1,
            });
            console.log('accountCredit', accountCredit);

            console.log('In Insurance Amount', insuranceAmount);
            await trans.addCreditAccount(
                account.AccountNumber,
                insuranceAmount,
            );
            accountCredit = accountCredit - insuranceAmount;
        }
        console.log(
            'previousData.modelInstance.AccountNumber',
            previousData.modelInstance.AccountNumber,
        );
        console.log('accountCredit', accountCredit);
        if (otherCRAmount) {
            console.log('In OtherCr Amount', otherCRAmount);
            await trans.addCreditAccount(
                branchCode + SPACE + 'INTEREST RECEIVED ON LOAN',
                otherCRAmount,
            );
            accountCredit = accountCredit - otherCRAmount;
        }
        console.log('accountCredit', accountCredit);
        console.log('Debit Accountdsfds', debitAccount.AccountNumber);
        await trans.addCreditAccount(debitAccount.AccountNumber, accountCredit);
        console.log('after this', debitAccount.AccountNumber);
        await trans.execute();
        previousData.data.transaction_uuid = trans.uuid;
        return previousData;
    }
}
