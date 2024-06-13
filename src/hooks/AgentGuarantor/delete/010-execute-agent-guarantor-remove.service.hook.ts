import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import AccountDocuments from 'src/models/AccountDocuments';
import AgentGuarantor from 'src/models/AgentGuarantor';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteRemoveGuarantorFromAgentHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AgentGuarantor)
        private agentGuarantorModel: typeof AgentGuarantor,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<AgentGuarantor>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        // throw new Error('delete anget guarantor');
        const association = await this.agentGuarantorModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        if (association) await association.destroy({ transaction });
        {
        }
        return previousData;
    }
}
