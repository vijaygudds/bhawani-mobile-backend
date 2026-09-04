import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { UserDTO } from '../../../../dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultSupplierAccountPurchaseTransactionDataDTO } from './supplier-account-transaction-purchase-create.dto';
import { TransactionService } from 'src/transaction/transaction.service';
import {
    BRANCH_TDS_ACCOUNT,
    SPACE,
    TRA_PURCHASE_ENTRY,
} from 'src/dto/constants';
import { AccountService } from 'src/account/account.service';
import AgentTDS from 'src/models/AgentTDS';

@Injectable()
export class CreatePurchaseTransactionOnExecutePurchaseAction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        @InjectModel(DefaultAccount)
        private defaultAccount: typeof DefaultAccount,
        @InjectModel(AgentTDS)
        private agentTDSModel: typeof AgentTDS,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            DefaultAccount,
            DefaultSupplierAccountPurchaseTransactionDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // console.log('Prucase Data Debug ===>>>>> ', previousData.data);
        // console.log('Prucase Data Debug ===>>>>> ', previousData.data.items);
        // throw new Error('vlkdfjg');
        // console.log('Prucase Data Items ===>>>>> ', previousData.data.items);
        previousData.data = await this._validateData(
            previousData.data,
            DefaultSupplierAccountPurchaseTransactionDataDTO,
        );
        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;

        const itemTrans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_PURCHASE_ENTRY,
            ),
            previousData.user.branch_id,
            previousData.data.narration,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
        );

        console.log('previousData.data.items', previousData.data.items);
        let tdsEntryTotalCommission = 0;
        let tdsEntryTotalGSt = 0;
        let totalCrAmount = 0;
        for (const item of previousData.data.items) {
            // throw new Error('vlkjl');
            let totalDrAmount = item.item_amount;
            let totalTaxAmount = 0;
            let totalsgstAmount = 0;
            let totalcgstAmount = 0;
            totalCrAmount += Number(item.item_amount);
            if (item.tax) {
                console.log('ItemAMouin ', typeof item.item_amount);
                console.log('cgst ', typeof item.cgst);
                console.log('sgst ', typeof item.sgst);
                console.log('igst ', typeof item.igst);
                console.log('tax exluded ', typeof item.tax_excluded);
                // const taxExcludedAmount: number = parseFloat(
                //     (item.item_amount / (1 + item.tax['value'] / 100)).toFixed(
                //         2,
                //     ),
                // );
                tdsEntryTotalCommission += Number(item.tax_excluded);
                console.log(
                    'item.item.AccountNumber =>>>>',
                    item.item.AccountNumber,
                );

                await itemTrans.addDebitAccount(
                    item.item.AccountNumber,
                    Number(item.tax_excluded),
                );
                totalDrAmount -= Number(item.tax_excluded);
                console.log('totalDrAmount =>>>>', totalDrAmount);
                // console.log('tax=== ', item.tax['label']);
                const gstString = item.tax['label'].split(' ')[0];
                // console.log('Prucase Data Tax string ===>>>>> ', gstString);
                if (gstString === 'GST') {
                    const sgstPercentage = item.tax['value'] / 2;
                    const cgstPercentage = item.tax['value'] / 2;
                    const sgstAccountNumber: string =
                        branchCode +
                        SPACE +
                        'SGST' +
                        SPACE +
                        sgstPercentage +
                        '%';
                    // console.log('sgstAccountNumber', sgstAccountNumber);
                    const sgstAccount =
                        await this.accountService.getAccountByAccountNumber(
                            sgstAccountNumber,
                            transaction,
                        );
                    const cgstAccountNumber =
                        branchCode +
                        SPACE +
                        'CGST' +
                        SPACE +
                        cgstPercentage +
                        '%';
                    // console.log('cgstAccountNumber', cgstAccountNumber);
                    const cgstAccount =
                        await this.accountService.getAccountByAccountNumber(
                            cgstAccountNumber,
                            transaction,
                        );
                    // console.log('totalDrAmount =>>>>', totalDrAmount);
                    // console.log('totalDrAmount =>>>>', totalDrAmount);
                    // totalTaxAmount =
                    //     Math.round(
                    //         (item.item_amount - taxExcludedAmount) * 100,
                    //     ) / 100;
                    tdsEntryTotalGSt += Number(item.cgst);
                    tdsEntryTotalGSt += Number(item.sgst);
                    // // const cgstAmount: number = Math.round((taxAmount / 2) * 100) / 100;
                    // // const sgstAmount: number = Math.round((taxAmount / 2) * 100) / 100;
                    // totalcgstAmount += Number(item.cgst);
                    // totalsgstAmount += Number(item.sgst);
                    // totalcgstAmount += parseFloat(
                    //     (((totalTaxAmount / 2) * 100) / 100).toFixed(2),
                    // );
                    // console.log('GST taxAmount =>>>>', totalTaxAmount);
                    await itemTrans.addDebitAccount(
                        sgstAccount.AccountNumber,
                        Number(item.sgst),
                    );
                    totalDrAmount -= totalsgstAmount;
                    console.log('totalsgstAmount =>>>>', totalsgstAmount);
                    console.log('totalDrAmount =>>>>', totalDrAmount);
                    await itemTrans.addDebitAccount(
                        cgstAccount.AccountNumber,
                        Number(item.cgst),
                    );
                    console.log('totalcgstAmount =>>>>', totalcgstAmount);
                    totalDrAmount -= totalcgstAmount;
                    console.log('totalDrAmount =>>>>', totalDrAmount);
                } else if (gstString == 'IGST') {
                    // const taxExcludedAmount: number = parseFloat(
                    //     (
                    //         item.item_amount /
                    //         (1 + item.tax['value'] / 100)
                    //     ).toFixed(2),
                    // );
                    // totalTaxAmount =
                    //     Math.round(
                    //         (item.item_amount - taxExcludedAmount) * 100,
                    //     ) / 100;
                    // console.log('IGST taxAmount =>>>>', totalTaxAmount);
                    tdsEntryTotalGSt += Number(item.igst);
                    const igstAccountNumber: string =
                        branchCode +
                        SPACE +
                        gstString +
                        SPACE +
                        item.tax['value'] +
                        '%';
                    console.log('igstAccountNumber =>>>>', igstAccountNumber);
                    const IGSTAccount =
                        await this.accountService.getAccountByAccountNumber(
                            igstAccountNumber,
                            transaction,
                        );
                    await itemTrans.addDebitAccount(
                        IGSTAccount.AccountNumber,
                        Number(item.igst),
                    );
                    console.log('totalTaxAmount =>>>>', totalTaxAmount);
                    totalDrAmount -= totalTaxAmount;
                }
                totalDrAmount = Math.round(totalDrAmount * 100) / 100;
                console.log('totalDrAmount =>>>>', totalDrAmount);
                console.log('totalDrAmount=> ', totalDrAmount);
            } else {
                await itemTrans.addDebitAccount(
                    item.item.AccountNumber,
                    totalDrAmount,
                );
            }
        }
        await itemTrans.addCreditAccount(
            previousData.modelInstance.AccountNumber,
            totalCrAmount,
        );
        if (previousData.data.invoice_no)
            itemTrans.setInvoiceNumber(previousData.data.invoice_no, false);

        console.log('totalCrAmount=> ', totalCrAmount);
        await itemTrans.execute();
        totalCrAmount = 0;
        const tdsAmount: number = previousData.data.tds_amount;
        if (tdsAmount) {
            console.log('tdsAmount', tdsAmount);
            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    BRANCH_TDS_ACCOUNT,
                ),
                previousData.user.branch_id,
                'BEING TDS AMOUNT DEDUCTED FROM ACCOUNT' +
                    SPACE +
                    previousData.modelInstance.AccountNumber,
                previousData.user.workingDate.toString(false),
                previousData.user.id,
                false,
                transaction,
                previousData.modelInstance.id, //check related account id or branch account id
            );
            const creditAccount =
                await this.accountService.getAccountByAccountNumber(
                    branchCode + SPACE + 'TDS Supplier',
                    transaction,
                );
            console.log(
                'addDebitAccount',
                previousData.modelInstance.AccountNumber,
            );
            await trans.addDebitAccount(
                previousData.modelInstance.AccountNumber,
                tdsAmount,
            );
            console.log('creditAccount', creditAccount.AccountNumber);
            await trans.addCreditAccount(
                creditAccount.AccountNumber,
                tdsAmount,
            );

            const tdsTransactionId = await trans.execute();

            await this.agentTDSModel.create(
                {
                    account_id: previousData.modelInstance.id,
                    created_at: previousData.user.workingDate.toString(),
                    remark: previousData.data.narration,
                    total_commission: tdsEntryTotalCommission,
                    tds: previousData.data.tds_amount,
                    tds_for: 'Supplier',
                    net_commission: 0,
                    gst: tdsEntryTotalGSt,
                    member_id: 0,
                    related_branch_id: previousData.modelInstance.branch_id,
                    saving_branch_id: creditAccount.branch_id,
                    transaction_id: tdsTransactionId,
                },
                {
                    transaction,
                },
            );
        }
        // try {
        // } catch (error) {
        //     throw error;
        // }
        // throw new Error('Could');
        return previousData;
    }
}
