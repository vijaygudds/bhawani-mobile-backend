import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import AgentTDS from 'src/models/AgentTDS';

@Injectable()
export class BeforeUpdateTransactionUpdateRelatedTdsEntryInTable extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AgentTDS)
        private tdsModel: typeof AgentTDS,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before transaction Edit  related transaction Rows',
            previousData.data.tdsData,
        );
        if (previousData.data.tdsData.length > 0) {
            const tds = await this.tdsModel.findOne({
                where: {
                    id: previousData.data.tdsData[0].id,
                },
                transaction,
            });
            // console.log(tds);
            if (tds) {
                tds.total_commission =
                    previousData.data.tdsData[0].total_commission;
                tds.tds = previousData.data.tdsData[0].tds;
                tds.net_commission =
                    previousData.data.tdsData[0].net_commission;
                tds.gst = previousData.data.tdsData[0].gst;
                await tds.save({ transaction });
            }
            console.log('Update Transaction Rows Amount Hook Working ');
        }
        // throw new Error('before 008');
        return previousData;
    }
}
