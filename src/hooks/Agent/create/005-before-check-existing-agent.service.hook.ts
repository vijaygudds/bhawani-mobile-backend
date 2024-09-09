import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { BeforeHookParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Member } from 'src/models/Member';
import Agent from 'src/models/Agent';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { AgentCreateDataDTO } from './agent-create.dto';

@Injectable()
export class CheckMemberExistingAgent extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Agent) private agentModel: typeof Agent,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<AgentCreateDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<AgentCreateDataDTO>> {
        // await this._validateData(previousData.data, SMAccountDataDTO);
        console.log('data-member-id==<> ', previousData.data.member_id);
        const member_existing_agent = await this.agentModel.findOne({
            where: {
                member_id: previousData.data.member_id,
            },
            transaction,
        });
        console.log('member_existing_agent==<> ', member_existing_agent);
        if (member_existing_agent) {
            throw new ValidationException({
                member_id: [
                    'Member is Allready Agent: ' +
                        member_existing_agent.member_id,
                ],
            });
        }

        return previousData;
    }
}
