import { Injectable } from '@nestjs/common';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Member } from 'src/models/Member';

@Injectable()
export class ExecuteMemberMarkDefaulterOrNormalHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<Member>,
        transaction: Transaction,
    ): Promise<any> {
        previousData.modelInstance.is_defaulter =
            !previousData.modelInstance.is_defaulter;
        console.log(
            'previousData.data.defaulter_status',
            previousData.data.defaulter_status,
        );
        if (!previousData.data.defaulter_status) {
            previousData.data.defaulter_status = '';
        } else {
            previousData.modelInstance.defaulter_status =
                previousData.data.defaulter_status;
        }
        await previousData.modelInstance.save({ transaction });
        return previousData;
    }
}
