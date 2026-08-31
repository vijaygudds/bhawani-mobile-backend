import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Branch from 'src/models/Branch';
import { Member } from 'src/models/Member';
import { Transaction } from 'sequelize';
import Scheme from 'src/models/Scheme';
import Account from 'src/models/Account';
import { UserDTO } from 'src/dto/user-token.dto';
import { SPACE } from 'src/dto/constants';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { MemorandumTransactionRowDataDTO } from './transaction-row-create.dto';
import { BhawaniConfig } from 'src/models/BhawaniConfig';

@Injectable()
export class CreateDefaultSupplierAccountOnSupplierCreate extends BaseHook {
    priority = 1;
    // AccountArray = defaultSchemeAccounts.SavingSchemeDefaultAccounts;

    constructor(
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
        @InjectModel(MemorandumTransaction)
        private transactionModel: typeof MemorandumTransaction,
        @InjectModel(MemorandumTransactionRow)
        private rowModel: typeof MemorandumTransactionRow,
        @InjectModel(BhawaniConfig)
        private configModel: typeof BhawaniConfig,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            MemorandumTransaction,
            MemorandumTransactionRowDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('previous Transaction Data => ', previousData);
        if (previousData.data.memoPenalty) return previousData;

        // throw new Error('nhi hai ');
        const newOldRelatedTrantype = {
            godowncharge_debited: 'godowncharge_debited',
            legal_notice_sent_for_bike_auction:
                'legal_notice_sent_for_bike_auction',
            final_recovery_notice_sent: 'final_recovery_notice_sent',
            cheque_returned: 'cheque_returned',
            notice_sent_after_cheque_returned:
                'notice_sent_after_cheque_returned',
            society_notice_sent: 'society_notice_sent',
            noc_handling_charge_received: 'noc_handling_charge_received',
            legal_notice_sent: 'legal_notice_sent',
            visit_charge: 'visit_done',
            legal_expenses_received: 'in_legal',
        };
        const branch = await this.branchModel.findOne({
            where: { id: previousData.user.branch_id },
            transaction,
        });
        const amount = previousData.data.amount;
        // try {
        for (const item of previousData.data.items) {
            // Generate narration for each item individually
            let itemNarration = previousData.data.narration || '';
            if (itemNarration) {
                itemNarration += SPACE + item.item.AccountNumber;
            } else {
                itemNarration = `Being ${previousData.data.transaction_type} Debited in ${item.item.AccountNumber}`;
            }
            console.log(
                'previousData.data.memorandum_type',
                previousData.data.memorandum_type,
            );

            const memorandum_transaction = await this.transactionModel.create(
                {
                    name: 0,
                    branch_id: branch.id,
                    memorandum_type: previousData.data.memorandum_type,
                    narration: itemNarration,
                    staff_id: previousData.user.id,
                },
                {
                    transaction,
                },
            );
            const accountDr = await this.accountModel.findOne({
                where: { id: item.item.id },
                transaction,
            });
            console.log('accountDr', accountDr);
            if (!accountDr) throw new Error('Dr Account not Found');
            const type =
                newOldRelatedTrantype[previousData.data.memorandum_type];
            console.log('account field type: ', type);
            if (type !== 'cheque_returned') {
                accountDr[`is_${type}`] = true;

                if (type === 'in_legal') {
                    accountDr.legal_filing_date =
                        previousData.user.workingDate.toString();
                } else {
                    accountDr[`${type}_on`] = previousData.user.workingDate;
                }

                await accountDr.save({ transaction });
            }

            let totalCrAmount = 0;
            let totalDrAmount = amount;
            const taxPercent = 18; //in percent like 18%
            let taxExcludedAmount: number = parseFloat(
                (amount / (1 + taxPercent / 100)).toFixed(2),
            );
            const taxAmount: number =
                Math.round((amount - taxExcludedAmount) * 100) / 100;
            const sgstAmount = Math.round((taxAmount / 2) * 100) / 100;
            const cgstAmount = Math.round((taxAmount / 2) * 100) / 100;
            console.log('taxAmount =>>>>', taxAmount);
            console.log('totalDrAmount =>>>>', totalDrAmount);
            console.log('taxExcludedAmount =>>>>', taxExcludedAmount);
            console.log('sgstAmount =>>>>', sgstAmount);
            console.log('cgstAmount =>>>>', cgstAmount);
            const sgstAccountNumber: string =
                branch.Code + SPACE + 'SGST' + SPACE + '9%';
            const sgstAccount = await this.accountModel.findOne({
                where: { AccountNumber: sgstAccountNumber },
                transaction,
            });
            const cgstAccountNumber =
                branch.Code + SPACE + 'CGST' + SPACE + '9%';
            const cgstAccount = await this.accountModel.findOne({
                where: { AccountNumber: cgstAccountNumber },
                transaction,
            });
            const customNarration = `{"${sgstAccountNumber}":${sgstAmount},"${cgstAccountNumber}":${cgstAmount}}`;
            taxExcludedAmount =
                Math.round((amount - (sgstAmount + cgstAmount)) * 100) / 100;
            await this.rowModel.create(
                {
                    account_id: accountDr.id,
                    memorandum_transaction_id: memorandum_transaction.id,
                    tax_narration: customNarration,
                    tax: 'GST 18',
                    tax_amount: taxAmount,
                    tax_percentage: 18,
                    amountCr: 0,
                    amountDr: amount,
                    created_at: previousData.user.workingDate.toString(
                        false,
                    ) as any,
                    tax_excluded_amount: taxExcludedAmount,
                },
                { transaction },
            );
            const getRowTrType = await this.configModel.findOne({
                where: { config_key: 'MEMORANDUM_TRANSACTION_ROWS' },
                transaction,
            });
            // console.log('getRowTrType', getRowTrType.config_value);
            const filteredConfigValues = getRowTrType.config_value
                .filter(
                    (config) =>
                        config.value === previousData.data.memorandum_type,
                )
                .map((config) => config.label);
            // previousData.data.memorandum_type.includes(config.value);

            console.log('Filtered Config Labels:', filteredConfigValues);
            console.log(
                'previousData.data.memorandum_type',
                previousData.data.memorandum_type,
            );
            console.log(
                'previousData.data.transaction_type',
                previousData.data.transaction_type,
            );
            if (taxExcludedAmount) {
                const crAccount = await this.accountModel.findOne({
                    where: {
                        AccountNumber:
                            branch.Code + SPACE + filteredConfigValues,
                    },
                    transaction,
                });
                if (!crAccount)
                    throw new Error(
                        `No account found:- ${
                            branch.Code + SPACE + filteredConfigValues
                        }`,
                    );
                console.log(
                    ' previousData.modelInstance.id',
                    previousData.modelInstance,
                );
                console.log(' crAccount', crAccount);
                console.log(
                    ' previousData.data.transaction_type',
                    previousData.data.transaction_type,
                );
                console.log(' branch.Code', branch.Code);
                await this.rowModel.create(
                    {
                        account_id: crAccount.id,
                        memorandum_transaction_id: memorandum_transaction.id,
                        tax_narration: null,
                        tax: null,
                        tax_amount: null,
                        tax_percentage: null,
                        amountCr: taxExcludedAmount,
                        amountDr: 0,
                        created_at: previousData.user.workingDate.toString(
                            false,
                        ) as any,
                        tax_excluded_amount: 0,
                    },
                    { transaction },
                );
                totalCrAmount += taxExcludedAmount;
                console.log('totalCrAmount1 =>>>>', totalCrAmount);
            }
            Math.round((taxPercent / 2) * 100) / 100;

            if (sgstAccount) {
                await this.rowModel.create(
                    {
                        account_id: sgstAccount.id,
                        memorandum_transaction_id: memorandum_transaction.id,
                        tax_narration: null,
                        tax: null,
                        tax_amount: null,
                        tax_percentage: null,
                        amountCr: sgstAmount,
                        amountDr: 0,
                        created_at: previousData.user.workingDate.toString(
                            false,
                        ) as any,
                        tax_excluded_amount: 0,
                    },
                    { transaction },
                );
                totalCrAmount += sgstAmount;
                console.log('totalCrAmount2 =>>>>', totalCrAmount);
            }
            if (cgstAccount) {
                await this.rowModel.create(
                    {
                        account_id: cgstAccount.id,
                        memorandum_transaction_id: memorandum_transaction.id,
                        tax_narration: null,
                        tax: null,
                        tax_amount: null,
                        tax_percentage: null,
                        amountCr: cgstAmount,
                        amountDr: 0,
                        created_at: previousData.user.workingDate.toString(
                            false,
                        ) as any,
                        tax_excluded_amount: 0,
                    },
                    { transaction },
                );
                totalCrAmount += cgstAmount;
                console.log('totalCrAmount3 =>>>>', totalCrAmount);
            }

            totalCrAmount = Math.round((totalCrAmount / 2) * 100) / 100;
            totalDrAmount = Math.round((amount / 2) * 100) / 100;
            console.log('totalCrAmount =>', totalCrAmount);
            console.log('totalDrAmount =>', totalDrAmount);
            if (totalCrAmount != totalDrAmount) {
                throw new Error('CR AND DR Amount Must Be Same ');
            }
        }
        // if (previousData.data.memorandum_type == 'visit_charge') {
        //     const lastVisitInSameMoth = accountDr.visit_done_on ==
        // }

        // const tax_name = 'GST 18%';
        // const tax = 100 + taxPercent;
        // let taxExcludedAmount: number = Math.round((amount / taxPercent) * 100) / 100;
        // } catch (error) {
        //     throw error;
        // }
        return previousData;
    }
}
