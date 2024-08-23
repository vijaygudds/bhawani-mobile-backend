import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import AgentGuarantor from 'src/models/AgentGuarantor';
import Agent from 'src/models/Agent';
import { AgentCreateDataDTO } from './agent-create.dto';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class DoEntryInAgentGuarantorsTableOnAgentCreate extends BaseHook {
    priority = 4;

    constructor(
        @InjectModel(AgentGuarantor)
        private agentGurantorModel: typeof AgentGuarantor,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Agent, AgentCreateDataDTO, UserDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        previousData.data = await this._validateData(
            previousData.data,
            AgentCreateDataDTO,
        );
        try {
            console.log(
                'Entering Agent Guarantors data => ',
                previousData.data.guarantors,
            );
            // throw new Error(previousData.data.joint_members);

            for (const guarantors of previousData.data.guarantors) {
                if (!guarantors) continue;
                await this.agentGurantorModel.create(
                    {
                        agent_id: previousData.modelInstance.id,
                        member_id: guarantors.id,
                    },
                    {
                        transaction,
                    },
                );
            }
        } catch (error) {
            throw new Error(error);
        }
        return previousData;
    }
}
