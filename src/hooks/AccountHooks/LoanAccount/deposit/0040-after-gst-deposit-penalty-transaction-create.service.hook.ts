import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import {
    CASH_ACCOUNT_SCHEME,
    SPACE,
    TRA_PENAL_INTEREST_AMOUNT_DEBIT,
    TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import Branch from 'src/models/Branch';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { Op } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ValidateLoanAccountDataAndCreatePenaltyReceivedDepositTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(MemorandumTransaction)
        private gstTransactionModel: typeof MemorandumTransaction,
        @InjectModel(MemorandumTransactionRow)
        private gstTransactionModelRow: typeof MemorandumTransactionRow,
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
        await this._validateData(previousData.data, AccountDepositDataDTO);
        // console.log('previousData.data.gstEntry==>', previousData.data);
        // throw new Error('gst penalty');
        // if (previousData.data.gstEntry > 0) {
        if (
            previousData.data.gstEntry > 0 &&
            previousData.data.memoPenalty &&
            previousData.data.TransferMode === 0
        ) {
            // Step 1: find matching memo record(s) for this account + type
            const memoRecords = await this.gstTransactionModel.findAll({
                where: {
                    // account_id: accJson.id,
                    memorandum_type: {
                        [Op.in]: [
                            TRA_PENAL_INTEREST_AMOUNT_DEBIT,
                            TRA_PENAL_INTEREST_AMOUNT_DEPOSIT,
                        ],
                    },
                },
                attributes: ['id'],
                transaction,
            });
            const memoIds = memoRecords.map((m) => m.id);
            // Step 2: sum rows linked to that memo
            const memorandumPenalty = memoIds.length
                ? await this.gstTransactionModelRow.sum('amountDr', {
                      where: {
                          memorandum_transaction_id: { [Op.in]: memoIds }, // adjust FK column name if different
                          account_id: previousData.modelInstance.id,
                      },
                      transaction,
                  })
                : 0;
            const memorandumPenaltyReceived = memoIds.length
                ? await this.gstTransactionModelRow.sum('amountCr', {
                      where: {
                          memorandum_transaction_id: { [Op.in]: memoIds }, // adjust FK column name if different
                          account_id: previousData.modelInstance.id,
                      },
                      transaction,
                  })
                : 0;
            const memorandumPenaltyRemaining =
                memorandumPenalty - memorandumPenaltyReceived;
            console.log(
                'memorandumPenaltyRemaining => ',
                memorandumPenaltyRemaining,
            );
            if (
                memorandumPenaltyRemaining < previousData.data.memorandumPenalty
            ) {
                throw new ValidationException({
                    penalty: [
                        "Can't deposit more than Debit Memorandum Penalty Amount " +
                            memorandumPenaltyRemaining,
                    ],
                });
            }

            console.log(
                'previousData-GSTdeposit memo penalty => ',
                previousData.data,
            );
            console.log(
                'gst first transaction_uuid',
                previousData.data.transaction_uuid,
            );
            // throw new Error('memo Penalty hai ');
            if (!previousData.user.branch_id) {
                previousData.user.branch_id =
                    previousData.data.debit_account.branch_id;
            }
            const currentBranch = await this.branchModel.findOne({
                where: { id: previousData.user.branch_id },
            });
            console.log('CurrentBranch => ', currentBranch.Code);
            const accountBranch = await this.branchModel.findOne({
                where: { id: previousData.modelInstance.branch_id },
            });
            console.log('AccountBranch => ', accountBranch.Code);
            // const branchCode = (await previousData.modelInstance.$get('branch')).Code;
            const amountType =
                previousData.data.debit_account.AccountNumber !=
                currentBranch.Code + SPACE + 'Cash Account'
                    ? 'Bank'
                    : 'CASH';
            console.log('amountType => ', amountType);
            // const narration = `Being ${previousData.data.transaction_type
            //     .replace('RECEIVED', ' ')
            //     .toUpperCase()} Debited in ${
            //     previousData.modelInstance.AccountNumber
            // }`;
            const narration = `Being ${previousData.data.transaction_type
                .replace('RECEIVED', ' ')
                .toUpperCase()} Debited in ${
                previousData.modelInstance.AccountNumber
            }`;

            // console.log('narration => ', narration);
            // $invoice_no = $transaction->newInvoiceNumber($this->app->now);
            // console.log(
            //     'previousData.data.transaction_type',
            //     previousData.data.transaction_type,
            // );

            const gstTrans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    previousData.data.memorandum_type,
                ),
                accountBranch.id,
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
            // let debitAccountNumber = previousData.data.debit_account;
            // if (!debitAccount) {
            //     debitAccount = await this.accountService.getAccountByAccountNumber(
            //         branchCode + SPACE + CASH_ACCOUNT_SCHEME,
            //         transaction,
            //     );
            // }
            const taxPercent = 18;
            const chargeAccount =
                await this.accountService.getAccountByAccountNumber(
                    // accountBranch.Code +
                    //     SPACE +
                    //     previousData.data.transaction_type,

                    accountBranch.Code +
                        SPACE +
                        'Penal Interest Received On' +
                        SPACE +
                        previousData.modelInstance.scheme_name,
                    transaction,
                );
            console.log('ChargeAccount =>>>', chargeAccount.AccountNumber);
            if (!chargeAccount)
                throw new Error(
                    'Account Number' +
                        accountBranch.Code +
                        SPACE +
                        'Penal Interest Received On' +
                        SPACE +
                        previousData.modelInstance.scheme_name +
                        'Not Found',
                );

            let totalCrAmount = 0;
            let totalDrAmount = 0;

            await gstTrans.addDebitAccount(
                previousData.modelInstance.AccountNumber,
                previousData.data.memorandumPenalty,
            );
            await gstTrans.addCreditAccount(
                chargeAccount.AccountNumber,
                previousData.data.memorandumPenalty,
            );
            console.log(
                'before gst transaction_uuid',
                previousData.data.transaction_uuid,
            );
            console.log('Memo penalty', previousData.data.memorandumPenalty);
            console.log(
                'Memo penalty',
                typeof previousData.data.memorandumPenalty,
            );
            previousData.data.transaction_uuid = gstTrans.uuid;
            previousData.data.transaction_id = await gstTrans.execute();
            console.log(
                'Not Same branch',
                currentBranch.Code + SPACE + accountBranch.Code,
            );
            // throw new Error('vdkljgkl');
            if (currentBranch.id != accountBranch.id) {
                console.log(
                    'Not Same branch',
                    currentBranch.Code + SPACE + accountBranch.Code,
                );
                // For the first transaction from current branch to account branch
                let branchDeviationNarration =
                    previousData.data.narration.trim();
                console.log(
                    'previousData.data.narration',
                    previousData.data.narration,
                );
                console.log(
                    'branchDeviationNarration',
                    branchDeviationNarration,
                );
                if (!branchDeviationNarration)
                    branchDeviationNarration = `Being Branch & Devision Deposited From ${currentBranch.Code} to ${accountBranch.Code} For ${previousData.data.transaction_type}`;
                console.log(
                    'branchDeviationNarration',
                    branchDeviationNarration,
                );
                const tranDivision =
                    this.transactionService.createNewTransaction(
                        await this.transactionService.getTransactionTypeId(
                            previousData.data.transaction_type,
                        ),
                        currentBranch.id,
                        branchDeviationNarration,
                        previousData.user.workingDate.toString(false),
                        previousData.user.id,
                        false,
                        transaction,
                        previousData.modelInstance.id,
                        previousData.data.transaction_reference_type,
                        previousData.data.transaction_reference,
                        previousData.data.transaction_uuid,
                    );
                if (previousData.data.debit_account) {
                    await tranDivision.addDebitAccount(
                        previousData.data.debit_account.AccountNumber,
                        previousData.data.memorandumPenalty,
                    );
                } else {
                    const cashAccount =
                        await this.accountService.getAccountByAccountNumber(
                            currentBranch.Code + SPACE + CASH_ACCOUNT_SCHEME,
                            transaction,
                        );
                    await tranDivision.addDebitAccount(
                        cashAccount.AccountNumber,
                        previousData.data.memorandumPenalty,
                    );
                }

                const devisionAccountNumber = `${accountBranch.Code} BRANCH & DIVISIONS FOR ${currentBranch.Code}`;
                const devisionAccount = await this.accountModel.findOne({
                    where: { AccountNumber: devisionAccountNumber },
                });
                if (!devisionAccount) {
                    throw new Error(
                        `${devisionAccountNumber} Account Not Found`,
                    );
                }

                await tranDivision.addCreditAccount(
                    devisionAccount.AccountNumber,
                    previousData.data.memorandumPenalty,
                );
                previousData.data.transaction_uuid = tranDivision.uuid;
                await tranDivision.execute();
                // For the second transaction from account branch
                let narration = previousData.data.narration.trim();
                if (!narration)
                    narration = `Being ${amountType} Deposited in ${previousData.modelInstance.AccountNumber}`;
                console.log('narration', narration);
                const transaction1 =
                    this.transactionService.createNewTransaction(
                        await this.transactionService.getTransactionTypeId(
                            previousData.data.transaction_type,
                        ),
                        accountBranch.id,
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

                const currentBranchDeviationAccountNumber = `${currentBranch.Code} BRANCH & DIVISIONS FOR ${accountBranch.Code}`;
                const currentBranchDeviationAccount =
                    await this.accountModel.findOne({
                        where: {
                            AccountNumber: currentBranchDeviationAccountNumber,
                        },
                    });

                if (!currentBranchDeviationAccount) {
                    throw new Error(
                        `${currentBranchDeviationAccountNumber} Account Not Found`,
                    );
                }

                await transaction1.addDebitAccount(
                    currentBranchDeviationAccount.AccountNumber,
                    previousData.data.memorandumPenalty,
                );
                await transaction1.addCreditAccount(
                    previousData.modelInstance.AccountNumber,
                    previousData.data.memorandumPenalty,
                );
                previousData.data.transaction_uuid = transaction1.uuid;
                await transaction1.execute();
            } else {
                console.log(
                    'same branch',
                    currentBranch.Code + SPACE + accountBranch.Code,
                );
                const narration = `BEING AMOUNT RECEIVED In ${amountType} For ${previousData.data.transaction_type.toUpperCase()} in ${
                    previousData.modelInstance.AccountNumber
                }`;
                console.log('narration', narration);
                console.log(
                    'previousData.data.narration',
                    previousData.data.narration,
                );
                // throw new Error('stop');
                const trans = this.transactionService.createNewTransaction(
                    await this.transactionService.getTransactionTypeId(
                        previousData.data.transaction_type,
                    ),
                    currentBranch.id,
                    previousData.data.narration.trim()
                        ? previousData.data.narration
                        : narration,
                    previousData.user.workingDate.toString(false),
                    previousData.user.id,
                    false,
                    transaction,
                    previousData.modelInstance.id,
                    previousData.data.transaction_reference_type,
                    previousData.data.transaction_reference,
                    previousData.data.transaction_uuid,
                );

                if (previousData.data.debit_account) {
                    await trans.addDebitAccount(
                        previousData.data.debit_account.AccountNumber,
                        previousData.data.memorandumPenalty,
                    );
                } else {
                    const cashAccount =
                        await this.accountService.getAccountByAccountNumber(
                            currentBranch.Code + SPACE + CASH_ACCOUNT_SCHEME,
                            transaction,
                        );
                    await trans.addDebitAccount(
                        cashAccount.AccountNumber,
                        previousData.data.memorandumPenalty,
                    );
                }

                await trans.addCreditAccount(
                    previousData.modelInstance.AccountNumber,
                    previousData.data.memorandumPenalty,
                );
                // trans.setInvoiceNumber(newInvoiceNo, true);
                console.log(
                    'before gst transaction 2 transaction_uuid',
                    previousData.data.transaction_uuid,
                );
                previousData.data.transaction_uuid = trans.uuid;

                await trans.execute();
                // throw new Error('gst');
                // this.accountModel.create({
                //     previousData.modelInstance[`is_${previousData.data.transaction_type}`] = true;
                // });
                // this.amount_from_account_model[`is_${form.transaction_type}`] = true;
                // this.amount_from_account_model[`${form.type}_on`] = new Date();
                // await this.amount_from_account_model.save();
            }

            //create Memorandum Tranaction Entry
            // const memoNarration = `Being CASH Deposited in ${previousData.modelInstance.AccountNumber}`;
            // const memorandumTransaction = await this.gstTransactionModel.create(
            //     {
            //         staff_id: previousData.user.id,
            //         branch_id: previousData.user.branch_id,
            //         memorandum_type: previousData.data.transaction_type, //isme lable aa rha hai par value dalni hai
            //         narration: memoNarration,
            //         name: 0,
            //     },
            // );

            const cashDefaultAccount =
                await this.accountService.getAccountByAccountNumber(
                    currentBranch.Code + SPACE + CASH_ACCOUNT_SCHEME,
                    transaction,
                );

            if (!previousData.data.debit_account) {
                previousData.data.debit_account.id = cashDefaultAccount.id;
            }
            // taxExcludedAmount = Math.round((amount - (sgstAmount + cgstAmount)) * 100) / 100;
            // await this.gstTransactionModelRow.create({
            //     account_id: previousData.data.debit_account.id,
            //     memorandum_transaction_id: memorandumTransaction.id,
            //     tax_narration: null,
            //     tax: null,
            //     tax_amount: null,
            //     tax_percentage: null,
            //     amountCr: 0,
            //     amountDr: previousData.data.memorandumPenalty,
            //     created_at: previousData.user.workingDate,
            //     tax_excluded_amount: 0,
            // });

            // // const crAccount = await this.accountModel.findOne({
            // //     where: { AccountNumber: currentBranch.Code + SPACE + previousData.data.transaction_type },
            // //     transaction,
            // // });
            // await this.gstTransactionModelRow.create({
            //     account_id: previousData.modelInstance.id,
            //     memorandum_transaction_id: memorandumTransaction.id,
            //     tax_narration: null,
            //     tax: null,
            //     tax_amount: null,
            //     tax_percentage: null,
            //     amountCr: previousData.data.memorandumPenalty,
            //     amountDr: 0,
            //     created_at: previousData.user.workingDate,
            //     tax_excluded_amount: 0,
            // });
            // totalCrAmount += previousData.data.memorandumPenalty;
            // console.log('totalCrAmount1 =>>>>', totalCrAmount);
            // Math.round((taxPercent / 2) * 100) / 100;

            // totalCrAmount = Math.round((totalCrAmount / 2) * 100) / 100;
            // totalDrAmount =
            //     Math.round((previousData.data.Amount / 2) * 100) / 100;
            // console.log('totalCrAmount =>', totalCrAmount);
            // console.log('totalDrAmount =>', totalDrAmount);

            const allocs = previousData.data.penaltyAllocations?.length
                ? previousData.data.penaltyAllocations
                : [{ amount: previousData.data.memorandumPenalty }];

            const memoNarration = `Being CASH Deposited in ${previousData.modelInstance.AccountNumber}`;

            for (const alloc of allocs) {
                const memorandumTransaction =
                    await this.gstTransactionModel.create(
                        {
                            staff_id: previousData.user.id,
                            branch_id: previousData.user.branch_id,
                            memorandum_type: previousData.data.transaction_type,
                            narration: memoNarration,
                            name: 0,
                        },
                        { transaction },
                    );

                await this.gstTransactionModelRow.create(
                    {
                        account_id: previousData.data.debit_account.id,
                        memorandum_transaction_id: memorandumTransaction.id,
                        tax_narration: null,
                        tax: null,
                        tax_amount: null,
                        tax_percentage: null,
                        amountCr: 0,
                        amountDr: alloc.amount,
                        created_at: previousData.user.workingDate,
                        tax_excluded_amount: 0,
                    },
                    { transaction },
                );

                await this.gstTransactionModelRow.create(
                    {
                        account_id: previousData.modelInstance.id,
                        memorandum_transaction_id: memorandumTransaction.id,
                        tax_narration: null,
                        tax: null,
                        tax_amount: null,
                        tax_percentage: null,
                        amountCr: alloc.amount,
                        amountDr: 0,
                        created_at: previousData.user.workingDate,
                        tax_excluded_amount: 0,
                    },
                    { transaction },
                );
            }
            if (totalCrAmount != totalDrAmount) {
                throw new Error('CR AND DR Amount Must Be Same ');
            }
        }
        console.log(
            'previousData.data.memorandumPenalty',
            previousData.data.memorandumPenalty,
        );
        console.log(
            'previousData.data.memorandumPenalty',
            typeof previousData.data.memorandumPenalty,
        );
        return previousData;
    }
}
