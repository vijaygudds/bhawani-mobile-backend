import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { DDSAccountCreateDataDTO } from './DDS-account-create.dto';
import { AgentCadreService } from 'src/agents/agent-cadre.service';
import { HelperService } from '../../../../helper/helper.service';
import Agent from 'src/models/Agent';

@Injectable()
export class UpdateAgentInTableOnDDSAccountOnCreate extends BaseHook {
    priority = 4;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private helperService: HelperService,
        private agentCadreService: AgentCadreService,
        @InjectModel(Agent) private agentModel: typeof Agent,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            DDSAccount,
            DDSAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<DDSAccount, DDSAccountCreateDataDTO>> {
        await this._validateData(previousData.data, DDSAccountCreateDataDTO);
        // const agent = previousData.data.agent_id;

        const crpb = previousData.modelInstance.scheme_json.CRPB as number;
        // const CumulativeBusinessCreditPoints = previousData.modelInstance.scheme_json.CumulativeBusinessCreditPoints;
        const amount = previousData.data.Amount;
        if (previousData.data.agent_id) {
            console.log(
                'previousData.data.agent_id===',
                previousData.data.agent_id,
            );
            await this.agentCadreService.addCRPB(
                previousData.data.agent_id,
                amount,
                crpb,
                transaction,
            );
        }
        return previousData;
    }
}
