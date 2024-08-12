import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';

@Injectable()
export class ReAdjustRelatedAccountBalanceOfTransactionRemove extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before transaction remove adjust account balance',
            previousData.data.deletedRowsData,
        );
        // throw new Error('before transaction remove adjust account balance');
        const deletedRowsData = previousData.data.deletedRowsData;

        // if (deletedRowsData && deletedRowsData.length > 0) {
        //     for (const relatedRowTrn of deletedRowsData) {
        //         // const rowTrn = await this.transactionModel.findOne({
        //         //     where: { id: relatedRowTrn.transaction_id },
        //         // });
        //         const trRows = await this.rowModel.findAll({
        //             where: { transaction_id: relatedRowTrn.transaction_id },
        //             transaction,
        //         });
        //         for (const row of trRows) {
        //             console.log('row.id === ', row.id);
        //             console.log('row.account_id === ', row.account_id);
        //             console.log('row.amountDr === ', row.amountDr);
        //             console.log('row.amountCr === ', row.amountCr);
        //             await this.adjustAccountBalance(
        //                 row.account_id,
        //                 row.amountDr,
        //                 row.amountCr,
        //                 transaction,
        //             );
        //         }
        //     }
        // }
        if (deletedRowsData && deletedRowsData.length > 0) {
            for (const deletedRow of deletedRowsData) {
                console.log('Processing deleted row:', deletedRow.id);
                await this.adjustAccountBalance(
                    deletedRow.account_id,
                    deletedRow.amountDr,
                    deletedRow.amountCr,
                    transaction,
                );
            }
        }

        // throw new Error('before');
        return previousData;
    }

    async adjustAccountBalance(
        account_id: number,
        amountDr: number,
        amountCr: number,
        transaction: Transaction,
    ): Promise<void> {
        // Implement logic to adjust the account balance based on the row data
        const rowAccount = await this.accountModel.findOne({
            where: { id: account_id },
            transaction,
        });
        console.log('rowAccount. ', rowAccount);
        console.log('amountCr before ', amountCr);
        console.log('amountDr before ', amountDr);
        console.log(
            'rowAccount.CurrentBalanceCr before ',
            rowAccount.CurrentBalanceCr,
        );
        console.log(
            'rowAccount.CurrentBalanceDr before ',
            rowAccount.CurrentBalanceDr,
        );
        if (rowAccount) {
            await rowAccount.decrement(
                {
                    CurrentBalanceCr: amountCr,
                    CurrentBalanceDr: amountDr,
                },
                { transaction },
            );
        }
        console.log(
            'rowAccount.CurrentBalanceCr After',
            rowAccount.CurrentBalanceCr,
        );
        console.log(
            'rowAccount.CurrentBalanceDr After',
            rowAccount.CurrentBalanceDr,
        );
        await rowAccount.save({ transaction });
        console.log(
            `Adjusting account balance for Account ID : ${rowAccount.id}`,
        );
    }
}
