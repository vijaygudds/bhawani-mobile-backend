import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { Transaction } from 'sequelize';
import { AfterHookParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Agent from 'src/models/Agent';
import { AgentCreateDataDTO } from './agent-create.dto';
import { InjectModel } from '@nestjs/sequelize';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { BhawaniQnatkControllerService } from '../../../bhawani-qnatk-controller.service';

@Injectable()
export class UpdateAgentSavingAccountNumberInTable extends BaseHook {
    priority = 3;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private sequelize: Sequelize,
        @InjectModel(SavingAccount) private accountModel: typeof SavingAccount,
        @InjectModel(Agent) private agentModel: typeof Agent,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Agent, AgentCreateDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParams<Agent, AgentCreateDataDTO>> {
        await this._validateData(previousData.data, AgentCreateDataDTO);

        const account = await this.accountModel.findOne({
            where: { id: previousData.data.account_id },
            order: [['id', 'DESC']],
            limit: 1,
            transaction,
        });
        if (!account) throw 'Agent Saving Account NOt Found';
        console.log('Agent Saving Account Found ==> ', account.AccountNumber);
        const agent = await this.agentModel.findOne({
            where: { id: previousData.modelInstance.id },
            transaction,
        });
        agent.AccountNumber = account.AccountNumber;
        await agent.save({ transaction });
        console.log('AgentAccount Found ==> ', agent.id);
        return previousData;
    }
}
