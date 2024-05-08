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
        private memberService: MemberService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('before transaction remove', previousData.data);
        // throw new Error('before transaction remove');
        const removeTransaction = await this.transactionModel.findOne({
            where: {
                id: previousData.data.transaction_id,
                // uuid: previousData.data.uuid,
            },
            transaction,
        });

        if (removeTransaction.uuid) {
            console.log('remove transaction UUID');
            // Update AccountTransaction and AccountTransactionRow
            const uuidTransaction = await this.transactionModel.findAll({
                where: { uuid: removeTransaction.uuid },
                transaction,
            });
            for (const tr of uuidTransaction) {
                const tdsRecord = await this.tdsModel.findOne({
                    where: { transaction_id: tr.id },
                    transaction,
                });
                if (tdsRecord) await tdsRecord.destroy({ transaction });
                const uuidTransactionRow = await this.rowModel.findAll({
                    where: { transaction_id: tr.id },
                    transaction,
                });
                for (const trRow of uuidTransactionRow) {
                    await trRow.destroy({ transaction });
                }
                await tr.destroy({ transaction });
            }
        } else {
            console.log('remove transaction transaction else');
            // Update AccountTransaction only
            await removeTransaction.destroy({ transaction });
            // Update AccountTransactionRow based on transaction_id
            const transactionRow = await this.rowModel.findAll({
                where: { transaction_id: removeTransaction.id },
                transaction,
            });
            for (const trRow of transactionRow) {
                await trRow.destroy({ transaction });
            }
            console.log('remove transaction transaction else end');
        }

        // throw new Error('estimate');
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
