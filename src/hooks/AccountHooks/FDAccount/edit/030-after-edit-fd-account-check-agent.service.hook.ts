import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import MISAccount from 'src/models/Accounts/FixedAndMis/MISAccount';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';

@Injectable()
export class AfterEditFDAccountCheckAgentIdExistOrNot extends BaseHook {
    priority = 3;

    constructor() {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<FDAccount>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log('previousData.data', previousData.data);
        if (!previousData.data.agent_id) {
            previousData.modelInstance.agent_id = 0;
            await previousData.modelInstance.save({ transaction });
        }
        return previousData;
    }
}
