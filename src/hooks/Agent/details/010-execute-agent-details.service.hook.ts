import { Injectable } from '@nestjs/common';
import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { HelperService } from '../../../helper/helper.service';
import { AccountTransactionRow } from '../../../models/AccountTransactionRow';
import Account from '../../../models/Account';
import { Member } from 'src/models/Member';
import Agent from 'src/models/Agent';
import AgentGuarantor from 'src/models/AgentGuarantor';
import AgentCadre from 'src/models/AgentCadre';

@Injectable()
export class ExecuteMemberAndAccountDetailsHook extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(Agent)
        private agent: typeof Agent,
        @InjectModel(Member)
        private agentMember: typeof Member,
        @InjectModel(AgentGuarantor)
        private agentGuarantor: typeof AgentGuarantor,
        @InjectModel(AgentCadre)
        private cadre: typeof AgentCadre,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<Agent, any, UserDTO>,
    ) {
        const Agent = previousData.modelInstance;
        const member = await this.agentMember.findOne({
            include: [
                {
                    model: Account,
                    as: 'accounts',
                    attributes: ['id', 'AccountNumber'],
                    where: { account_type: 'SM' },
                },
            ],
            where: { id: previousData.modelInstance.member_id },
        });
        const sponsor = await this.agent.findOne({
            include: [Member, AgentCadre],
            where: { id: previousData.modelInstance.sponsor_id },
        });
        const cadre = await this.cadre.findOne({
            where: { id: previousData.modelInstance.cadre_id },
        });
        const guarantor = await this.agentGuarantor.findAll({
            include: [Member],
            where: { agent_id: previousData.modelInstance.id },
        });
        console.log('agent', Agent.member_id);

        // return {
        //     Agent: Agent.toJSON(),
        //     member: member.toJSON(),
        //     cadre: cadre.toJSON(),
        //     sponsor: sponsor.toJSON(),
        //     guarantors: guarantor.map((guarantor) => guarantor.toJSON()),
        //     // agentGuarantor: guarantor.map((guarantor) => guarantor.toJSON()),
        //     // agentMember: member.toJSON(),
        //     // agent: Agent.toJSON(),
        //     // agentGuarantor: guarantor.map((guarantor) => guarantor.toJSON()),
        //     // accounts: member.accounts.map((account) => account.toJSON()),
        // };
        return {
            Agent: Agent ? Agent.toJSON() : null,
            member: member ? member.toJSON() : null,
            cadre: cadre ? cadre.toJSON() : null,
            sponsor: sponsor ? sponsor.toJSON() : null,
            // guarantors: guarantor ? guarantor.map((g) => g.toJSON()) : [],
        };
    }
}
