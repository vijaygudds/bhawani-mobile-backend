import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Agent from 'src/models/Agent';

@Injectable()
export class BeforeDeleteCadreCheckCadreInAgents extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Agent)
        private agentModel: typeof Agent,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Cadre Delete', previousData.data);
        const agent = await this.agentModel.findAll({
            where: {
                cadre_id: previousData.data.id,
            },
            transaction,
        });

        if (agent.length > 0) {
            console.log('accounts', agent);
            throw new ValidationException({
                Cadre: ['Cadre has already In Agents'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
