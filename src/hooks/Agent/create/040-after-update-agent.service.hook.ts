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
import { Member } from 'src/models/Member';

@Injectable()
export class UpdateMemberIsAgentInTable extends BaseHook {
    priority = 3;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private sequelize: Sequelize,
        @InjectModel(Member) private member: typeof Member,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Member, AgentCreateDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParams<Member, AgentCreateDataDTO>> {
        await this._validateData(previousData.data, AgentCreateDataDTO);

        const member = await this.member.findOne({
            where: { id: previousData.data.member_id },
            order: [['id', 'DESC']],
            limit: 1,
            transaction,
        });
        if (!member) throw 'Member Not Found';
        console.log('Agent Member ==> ', member);

        member.is_agent = true;
        await member.save({ transaction });
        // throw new Error('Agent Member');
        return previousData;
    }
}
