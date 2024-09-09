import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AgentCadreService } from 'src/agents/agent-cadre.service';
import { HelperService } from '../../../../helper/helper.service';
import Agent from 'src/models/Agent';
import MISAccount from 'src/models/Accounts/FixedAndMis/MISAccount';
import { MisAccountCreateDataDTO } from './Mis-account-create.dto';

@Injectable()
export class UpdateAgentInTableOnMISAccountOnCreate extends BaseHook {
    priority = 3;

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
            MISAccount,
            MisAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<MISAccount, MisAccountCreateDataDTO>> {
        await this._validateData(previousData.data, MisAccountCreateDataDTO);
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
