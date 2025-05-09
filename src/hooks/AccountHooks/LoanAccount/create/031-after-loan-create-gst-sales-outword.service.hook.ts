import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { GSTInward } from 'src/models/GSTInward';
import GstInwardTransactionRow from 'src/models/GstInwardTransactionRow';
import { AccountTransaction } from 'src/models/AccountTransaction';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';

@Injectable()
export class AfterGstEntryCreateGstOutWordRecord extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(GSTInward)
        private outWordModel: typeof GSTInward,
        @InjectModel(AccountTransaction)
        private traModel: typeof AccountTransaction,
        @InjectModel(GstInwardTransactionRow)
        private gstRowModel: typeof GstInwardTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >
    > {
        // throw new Error('vljflsdffl');
        if (previousData.modelInstance.account_type === 'Two Wheeler Loan') {
            console.log('previousData-General-OutWord => ', previousData.data);
            const trans_model = await this.traModel.findOne({
                where: {
                    id: previousData.data.transaction_id,
                },
                transaction,
            });
            const rowModel = await this.gstRowModel.findOne({
                where: {
                    transaction_id: previousData.data.transaction_id,
                    account_id: previousData.modelInstance.id,
                },
                transaction,
            });
            const insuranceAmount =
                previousData.data.extra_info.insurance_amount;
            const taxPercent = 18;
            const taxExcludedAmount: number = parseFloat(
                (insuranceAmount / (1 + taxPercent / 100)).toFixed(2),
            );
            const totalTaxAmount =
                Math.round((insuranceAmount - taxExcludedAmount) * 100) / 100;
            const gstTaxAmount = parseFloat(
                (((totalTaxAmount / 2) * 100) / 100).toFixed(2),
            );
            console.log('gstTaxAmount ===  ', gstTaxAmount);
            console.log('insuranceAmount ===  ', insuranceAmount);
            console.log('taxExcludedAmount ===  ', taxExcludedAmount);
            console.log('totalTaxAmount 12313 ===  ', totalTaxAmount);
            // throw new Error('vljflsdffl');
            await this.outWordModel.create(
                {
                    // transaction_type_id: trans_model.transaction_type_id,
                    transaction_type_id: 66,
                    transaction_id: trans_model.id,
                    transaction_row_id: rowModel.id,
                    account_id: rowModel.account_id,
                    supplier_id: 0, // Assuming the supplier_id is the same as the taxable_amount's account_id
                    taxable_amount: taxExcludedAmount,
                    total_amount: insuranceAmount,
                    tax_rate: 'GST 18 %',
                    cgst: gstTaxAmount,
                    sgst: gstTaxAmount,
                    igst: 0,
                    total_gst: totalTaxAmount,
                    transaction_created_at: trans_model.created_at,
                    branch_id: rowModel.branch_id,
                    // invoice_no: trans_model.invoice_no,
                    invoice_no: trans_model.SaleInvoiceNo,
                    status: 'Sale',
                    allow_date: previousData.user.workingDate.toString(false),
                },
                { transaction },
            );
        }
        // throw new Error('this out word files entry Loan');
        return previousData;
    }
}
