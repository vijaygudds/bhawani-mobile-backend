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
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';
import { FDAccountCreateDataDTO } from './FD-account-create.dto';

@Injectable()
export class UpdateAgentInTableOnFDAccountOnCreate extends BaseHook {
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
            FDAccount,
            FDAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<FDAccount, FDAccountCreateDataDTO>> {
        await this._validateData(previousData.data, FDAccountCreateDataDTO);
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
