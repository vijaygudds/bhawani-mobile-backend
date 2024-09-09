import { Injectable } from '@nestjs/common';

import { BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { AgentCreateDataDTO } from './agent-create.dto';
import { AgentCadreService } from 'src/agents/agent-cadre.service';

@Injectable()
export class ValidateSMAccountData extends BaseHook {
    priority = 2;

    constructor(private agnetCadreService: AgentCadreService) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        previousData.data.code_no =
            await this.agnetCadreService.generateNextAgentCode();
        const data = await this._validateData(
            previousData.data,
            AgentCreateDataDTO,
        );
        console.log('previousData.data.code_no==> ', previousData.data.code_no);
        return { ...previousData, data };
    }
}
