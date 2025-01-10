import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRequest } from 'src/models/AccountTransactionRequest';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import AgentTDS from 'src/models/AgentTDS';
import { GSTInward } from 'src/models/GSTInward';

@Injectable()
export class BeforeTransactionRemoveCheckData extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransactionRequest)
        private transactionRequestModel: typeof AccountTransactionRequest,
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(AgentTDS)
        private tdsModel: typeof AgentTDS,
        @InjectModel(GSTInward)
        private gstModel: typeof GSTInward,
        private memberService: MemberService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('execute transaction remove', previousData.data);
        // throw new Error('estimate');
        const deletedRowsData = previousData.data.deletedRowsData;

        if (deletedRowsData && deletedRowsData.length > 0) {
            for (const relatedRowTrn of deletedRowsData) {
                const gstEntry = await this.gstModel.findOne({
                    where: { transaction_id: relatedRowTrn.transaction_id },
                    transaction,
                });
                if (gstEntry) {
                    await gstEntry.destroy({ transaction });
                }
                const deletedTransaction = await this.transactionModel.findOne({
                    where: { id: relatedRowTrn.transaction_id },
                    transaction,
                });
                if (deletedTransaction) {
                    await deletedTransaction.destroy({ transaction });
                }
            }
        }
        const requestType = await this.transactionRequestModel.findOne({
            where: {
                transaction_id: previousData.data.transaction_id,
                status: 'Request',
                request_type: 'Remove',
                // uuid: previousData.data.uuid,
            },
            transaction,
        });
        requestType.status = 'Completed';
        requestType.executed_by_id = previousData.user.id;
        await requestType.save({ transaction });
        return previousData;
    }
}
