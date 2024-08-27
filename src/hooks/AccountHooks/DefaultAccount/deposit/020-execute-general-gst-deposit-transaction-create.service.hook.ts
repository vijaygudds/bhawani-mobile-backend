import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { SPACE, TRA_GENERAL_GST } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import Branch from 'src/models/Branch';
import { InjectModel } from '@nestjs/sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultAccountDepositDataDTO } from './default-account-deposit.dto';

@Injectable()
export class ValidateLoanAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Branch) private branchModel: typeof Branch,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >
    > {
        if (previousData.data.gstEntry > 0) {
            // throw new Error('file 020');
            // if (typeof previousData.data.debit_account === 'string') {
            //     previousData.data.debit_account = JSON.parse(
            //         previousData.data.debit_account,
            //     );
            // }
            await this._validateData(
                previousData.data,
                DefaultAccountDepositDataDTO,
            );
            console.log(
                'previousData-General-GSTdeposit => ',
                previousData.data,
            );
            const currentBranch = await this.branchModel.findOne({
                where: { id: previousData.user.branch_id },
            });
            const newInvoiceNo = await this.transactionService.newInvoiceNumber(
                new Date(previousData.user.workingDate.toString()),
                previousData.user,
                transaction,
            );
            // throw new Error(`Invoice number ${newInvoiceNo}`);
            console.log('CurrentBranch => ', currentBranch.Code);
            const gstTrans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_GENERAL_GST,
                ),
                currentBranch.id,
                previousData.data.narration,
                previousData.user.workingDate.toString(false),
                previousData.user.id,
                false,
                transaction,
                previousData.data.debit_account.id,
                previousData.data.transaction_reference_type,
                previousData.data.transaction_reference,
            );
            const taxPercent = 18;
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
            const totalCrAmount = 0;
            const totalDrAmount = 0;
            let totalTaxAmount = 0;
            let totalsgstAmount = 0;
            let totalcgstAmount = 0;
            const taxExcludedAmount: number = parseFloat(
                (previousData.data.Amount / (1 + taxPercent / 100)).toFixed(2),
            );
            console.log('taxExcludedAmount =>>>', taxExcludedAmount);
            totalTaxAmount =
                Math.round(
                    (previousData.data.Amount - taxExcludedAmount) * 100,
                ) / 100;
            console.log('totalTaxAmount =>>>', totalTaxAmount);
            // const sgstAmount: number = Math.round((taxAmount / 2) * 100) / 100;
            // const cgstAmount: number = Math.round((taxAmount / 2) * 100) / 100;
            totalsgstAmount += parseFloat(
                (((totalTaxAmount / 2) * 100) / 100).toFixed(3),
            );
            totalcgstAmount += parseFloat(
                (((totalTaxAmount / 2) * 100) / 100).toFixed(3),
            );
            console.log('totalsgstAmount =>>>', totalsgstAmount);
            console.log('totalcgstAmount =>>>>', totalcgstAmount);

            gstTrans.setInvoiceNumber(newInvoiceNo, true);

            await gstTrans.addDebitAccount(
                previousData.data.debit_account.AccountNumber,
                previousData.data.Amount,
            );
            await gstTrans.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                taxExcludedAmount,
            );
            await gstTrans.addCreditAccount(
                sgstAccount.AccountNumber,
                totalsgstAmount,
            );
            await gstTrans.addCreditAccount(
                cgstAccount.AccountNumber,
                totalcgstAmount,
            );
            console.log(
                'previousData.data.gstEntry 12313 ===  ',
                previousData.data.gstEntry,
            );
            await gstTrans.execute();
        }

        return previousData;
    }
}
