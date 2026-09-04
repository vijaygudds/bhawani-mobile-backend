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

@Injectable()
export class AfterGstEntryCreateGstOutWordRecord extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(GSTInward)
        private outWordModel: typeof GstInwardTransactionRow,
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
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountDepositDataDTO, UserDTO>
    > {
        // throw new Error('vljflsdffl');
        // if (previousData.data.gstEntry > 0) {
        if (
            previousData.data.gstEntry === 1 &&
            previousData.data.memoPenalty === 0 &&
            previousData.data.TransferMode === 0
        ) {
            // throw new Error('no this is gst deposit sales entry');
            // console.log(
            //     'previousData-General-OutWord => ',
            //     previousData.modelInstance,
            // );
            const trans_model = await this.traModel.findOne({
                where: {
                    id: previousData.data.transaction_id,
                    is_sale_invoice: true,
                },
                transaction,
            });
            const rowModel = await this.gstRowModel.findOne({
                where: {
                    transaction_id: trans_model.id,
                    account_id: previousData.modelInstance.id,
                },
                transaction,
            });
            // const uuidModel = await this.traModel.findOne({
            //     where: { uuid: trans_model.uuid },
            //     transaction,
            // });
            console.log('previousData.data.transaction_id', previousData.data);
            console.log('transaction model', trans_model);
            // console.log('uuidModel', uuidModel);
            // console.log('rowMOdel =>>>', rowModel);
            const taxPercent = 18;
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
            const total_gst = totalcgstAmount + totalsgstAmount;
            console.log('totalsgstAmount =>>>', totalsgstAmount);
            console.log('totalcgstAmount =>>>>', totalcgstAmount);

            console.log(
                'previousData.data.gstEntry 12313 ===  ',
                previousData.data.gstEntry,
            );
            await this.outWordModel.create(
                {
                    transaction_type_id: trans_model.transaction_type_id,
                    transaction_id: trans_model.id,
                    transaction_row_id: rowModel.id,
                    account_id: rowModel.account_id,
                    supplier_id: 0, // Assuming the supplier_id is the same as the taxable_amount's account_id
                    taxable_amount: taxExcludedAmount,
                    total_amount: previousData.data.Amount,
                    tax_rate: 'GST 18 %',
                    cgst: totalcgstAmount,
                    sgst: totalsgstAmount,
                    igst: 0,
                    total_gst: total_gst,
                    transaction_created_at: trans_model.created_at,
                    branch_id: rowModel.branch_id,
                    invoice_no: trans_model.invoice_no,
                    status: 'Sale',
                    allow_date: previousData.user.workingDate.toString(false),
                },
                { transaction },
            );
            console.log(
                'previousData.data.gstEntry 456666 ===  ',
                previousData.data.gstEntry,
            );
            console.log('previousData.data.transaction_id', previousData.data);
            // throw new Error('this out word files entry Loan');
        }
        return previousData;
    }
}
