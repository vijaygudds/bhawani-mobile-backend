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
export class MemorandumApplyForPenaltyTransaction extends BaseHook {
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
        if (!previousData.data.memoPenalty) return previousData;

        // throw new Error('hai ');
        // throw new Error('Charges Apply');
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
                itemNarration = `Being ${previousData.data.memorandum_type} Debited in ${item.item.AccountNumber}`;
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

            let totalCrAmount = 0;
            let totalDrAmount = amount;

            await this.rowModel.create(
                {
                    account_id: accountDr.id,
                    memorandum_transaction_id: memorandum_transaction.id,
                    tax_narration: null,
                    tax: null,
                    tax_amount: 0,
                    tax_percentage: 0,
                    amountCr: 0,
                    amountDr: amount,
                    created_at: previousData.user.workingDate.toString(
                        false,
                    ) as any,
                    tax_excluded_amount: 0,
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
            const crAccount = await this.accountModel.findOne({
                where: {
                    AccountNumber:
                        branch.Code +
                        SPACE +
                        'Penal Interest Received On' +
                        SPACE +
                        accountDr.scheme_name,
                },
                transaction,
            });
            if (!crAccount)
                throw new Error(
                    `No account found:- ${
                        branch.Code +
                        SPACE +
                        'Penal Interest Received On' +
                        SPACE +
                        accountDr.scheme_name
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
                    amountCr: amount,
                    amountDr: 0,
                    created_at: previousData.user.workingDate.toString(
                        false,
                    ) as any,
                    tax_excluded_amount: 0,
                },
                { transaction },
            );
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
