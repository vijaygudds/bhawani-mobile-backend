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
    TRA_INSURANCE_PROCESSING_FEES,
    TRA_LOAN_ACCOUNT_OPEN,
} from 'src/dto/constants';
import LoanAccount from '../../../../models/Accounts/Loan/LoanAccount';
import { UserDTO } from '../../../../dto/user-token.dto';
import Scheme from 'src/models/Scheme';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import Branch from 'src/models/Branch';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class CreateDefaultTransactionPendingLoanAccountOnCreate extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Branch) private branchModel: typeof Branch,
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private qnatkControllerService: BhawaniQnatkControllerService,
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
        previousData.data = await this._validateData(
            previousData.data,
            PendingLoanAccountCreateDataDTO,
        );

        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;

        const fromAccount = previousData.data.extra_info.loan_from_account;
        let insuranceAmount = previousData.data.extra_info.insurance_amount;
        const otherCRAmount =
            previousData.data.extra_info.other_account_cr_amount;
        // let processingFees = previousData.modelInstance.scheme_json
        //     .ProcessingFees as number;
        // const processingFeesinPercent = previousData.modelInstance.scheme_json
        //     .ProcessingFeesinPercent as number;
        console.log('fist amount', previousData.modelInstance.Amount);
        let processingFees = 0;
        let accountCredit = previousData.modelInstance.Amount;
        // let accountCredit = previousData.modelInstance.Amount - processingFees;
        // console.log('after processing amount', accountCredit);
        const schemeName = previousData.data.scheme_name;

        // if (processingFeesinPercent) {
        //     processingFees =
        //         (previousData.modelInstance.Amount * processingFees) / 100;
        //     accountCredit = previousData.modelInstance.Amount - processingFees;
        //     console.log('In processing percent', accountCredit);
        // }
        // New logic: Only calculate processing fees if otherCRAmount is not present

        if (!otherCRAmount) {
            let processingFeesinPercent = previousData.modelInstance.scheme_json
                .ProcessingFeesinPercent as number;
            processingFees = previousData.modelInstance.scheme_json
                .ProcessingFees as number;

            if (processingFeesinPercent) {
                processingFees =
                    (previousData.modelInstance.Amount * processingFees) / 100;
            }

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
        // const invoice_no = 0;
        // if(otherCRAmount){
        // 	invoice_no = this.transactionService->newInvoiceNumber(previousData.user.workingDate);
        // }
        const newInvoiceNo = await this.transactionService.newInvoiceNumber(
            new Date(previousData.user.workingDate.toString()),
            previousData.user,
            transaction,
        );
        console.log('Branch id => ', previousData.data.branch_id);
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_LOAN_ACCOUNT_OPEN,
            ),
            previousData.data.branch_id,
            narration,
            previousData.user.workingDate.toString(false),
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

        if (
            previousData.modelInstance.account_type != 'Loan Against Deposit' &&
            processingFees > 0
        ) {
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
        let account = await this.accountModel.findOne({
            where: {
                branch_id: previousData.modelInstance.branch_id,
                AccountNumber:
                    branchCode + SPACE + TRA_INSURANCE_PROCESSING_FEES,
            },
            limit: 1,
        });
        console.log('processingFees', processingFees);

        if (insuranceAmount) {
            console.log('if insuranceAmount', insuranceAmount);
            console.log(
                'previousData.modelInstance.branch_id',
                previousData.modelInstance.branch_id,
            );

            if (
                previousData.modelInstance.account_type ===
                'Loan Against Deposit'
            ) {
                account = await this.accountModel.findOne({
                    where: {
                        // branch_id: previousData.modelInstance.branch_id,
                        member_id: previousData.modelInstance.member_id,
                        account_type: 'SM',
                    },
                    limit: 1,
                });
                const shareInfo = {
                    deposit_in_account: {
                        member: { id: previousData.modelInstance.member_id },
                    },
                    Amount: insuranceAmount,
                    status: 'Issued',
                    ActiveStatus: true,
                };
                await this.qnatkControllerService.addNew<UserDTO>(
                    'Share',
                    shareInfo,
                    previousData.user,
                    transaction,
                );
            }

            // console.log('accountCredit', accountCredit);
            let gstTaxAmount = 0;
            if (
                previousData.modelInstance.account_type === 'Two Wheeler Loan'
            ) {
                trans.setInvoiceNumber(newInvoiceNo, true);
                const currentBranch = await this.branchModel.findOne({
                    where: { id: previousData.user.branch_id },
                });
                const sgstAccountNumber: string =
                    currentBranch.Code + SPACE + 'SGST' + SPACE + '9%';

                console.log('sgstAccountNumber =>>>', sgstAccountNumber);
                const sgstAccount =
                    await this.accountService.getAccountByAccountNumber(
                        sgstAccountNumber,
                        transaction,
                    );
                const cgstAccountNumber =
                    currentBranch.Code + SPACE + 'CGST' + SPACE + '9%';
                console.log('cgstAccountNumber =>>>', cgstAccountNumber);
                const cgstAccount =
                    await this.accountService.getAccountByAccountNumber(
                        cgstAccountNumber,
                        transaction,
                    );
                const taxPercent = 18;
                const taxExcludedAmount: number = parseFloat(
                    (insuranceAmount / (1 + taxPercent / 100)).toFixed(2),
                );

                console.log('In Insurance Amount', insuranceAmount);
                console.log('taxExcludedAmount =>>>', taxExcludedAmount);
                const totalTaxAmount =
                    Math.round((insuranceAmount - taxExcludedAmount) * 100) /
                    100;
                console.log('totalTaxAmount =>>>', totalTaxAmount);
                gstTaxAmount = parseFloat(
                    (((totalTaxAmount / 2) * 100) / 100).toFixed(2),
                );
                console.log('In GST Amount', gstTaxAmount);
                insuranceAmount = insuranceAmount - gstTaxAmount * 2;
                console.log('In creditInsuranceAmount Amount', insuranceAmount);
                await trans.addCreditAccount(
                    sgstAccount.AccountNumber,
                    gstTaxAmount,
                );
                await trans.addCreditAccount(
                    cgstAccount.AccountNumber,
                    gstTaxAmount,
                );
            }
            console.log('Insurance Account', account);
            await trans.addCreditAccount(
                account.AccountNumber,
                insuranceAmount,
            );
            accountCredit = accountCredit - insuranceAmount - gstTaxAmount * 2;
            console.log('after insuring account less', accountCredit);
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
        previousData.data.transaction_uuid = trans.uuid;
        previousData.data.transaction_id = await trans.execute();
        return previousData;
    }
}
