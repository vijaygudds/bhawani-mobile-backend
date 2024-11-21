import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Transaction } from 'sequelize';
import { AfterHookParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniQnatkControllerService } from '../../../bhawani-qnatk-controller.service';
import AgentTDS from 'src/models/AgentTDS';

@Injectable()
export class UpdateAgentTDSEntryCreateDateInTable extends BaseHook {
    priority = 3;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private sequelize: Sequelize,
        @InjectModel(AgentTDS) private tdsModel: typeof AgentTDS,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<AgentTDS>,
        transaction: Transaction,
    ): Promise<AfterHookParams<AgentTDS>> {
        // await this._validateData(previousData.data, AgentCreateDataDTO);
        // previousData.modelInstance.created_at = previousData.data.created_date;
        // await previousData.modelInstance.save({ transaction });

        // console.log('previousData.data TDS', previousData.data);
        // console.log('previousData TDS', previousData.modelInstance.created_at);

        // throw new Error('Invalid');
        // const account = await this.accountModel.findOne({
        //     where: { id: previousData.data.account_id },
        //     order: [['id', 'DESC']],
        //     limit: 1,
        //     transaction,
        // });
        // agent.AccountNumber = account.AccountNumber;
        // await agent.save({ transaction });
        // console.log('AgentAccount Found ==> ', agent.id);
        return previousData;
    }
}
