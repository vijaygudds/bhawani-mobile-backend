import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import Supplier from 'src/models/Memorandum/Supplier';

@Injectable()
export class ExecuteSupplierActivateHook implements HookInterface {
    priority = 1;

    async execute(
        previousData: ActionExecuteParams<Supplier>,
        originalData: ActionExecuteParams<Supplier>,
        transaction: Transaction,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        previousData.modelInstance.is_active = true;
        return await previousData.modelInstance.save();
    }
}
