import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import AgentTDS from 'src/models/AgentTDS';

@Injectable()
export class RemoveTDSEntryForRelatedAccountOfTransactionRemove extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(AgentTDS)
        private tdsModel: typeof AgentTDS,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before transaction remove Remove TDSEntry for related account of transaction',
            previousData.data,
        );

        const deletedRowsData = previousData.data.deletedRowsData;

        if (deletedRowsData && deletedRowsData.length > 0) {
            for (const relatedRowTrn of deletedRowsData) {
                await this.deleteTdsEntry(
                    relatedRowTrn.transaction_id,
                    transaction,
                );
            }
        }

        // throw new Error('before');
        return previousData;
    }

    async deleteTdsEntry(
        transactionId: number,
        transaction: Transaction,
    ): Promise<void> {
        // Implement logic to adjust the account balance based on the row data
        const tdsEntry = await this.tdsModel.findOne({
            where: { transaction_id: transactionId },
            transaction,
        });
        if (tdsEntry) {
            console.log(
                `Remove Tds Record  for RelatedTransaction  : ${tdsEntry.id}`,
            );
            await tdsEntry.destroy({ transaction });
        }
    }
}
