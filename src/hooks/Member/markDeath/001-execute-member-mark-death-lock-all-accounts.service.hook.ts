import { Injectable } from '@nestjs/common';
import { HookInterface } from '../../../qnatk/src/hooks/hook.interface';
import { Member } from '../../../models/Member';
import { ActionExecuteParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';

@Injectable()
export class ExecuteMemberMarkDeathLockAllAccountsHook
    implements HookInterface
{
    priority = 1;
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
    ) {}
    async execute(
        previousData: ActionExecuteParams<Member>,
        // originalData: ActionExecuteParams<Member>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Member Mark Death Lock All Account', previousData);
        const accounts = await this.accountModel.findAll({
            where: {
                member_id: previousData.modelInstance.id,
            },
            transaction,
        });
        // throw new Error('Member Mark Death Lock All Account');
        if (accounts.length > 0) {
            for (const acc of accounts) {
                // in loop lock like below
                acc.LockingStatus = true;
                acc.locking_type = 'Member Death';

                acc.lock_status_changed_reason =
                    'this Account is Locked because this account Member is No More';
                await acc.save({ transaction });
            }
        }
        previousData.modelInstance.MarkDeath = true;
        previousData.modelInstance.is_active = false;
        return await previousData.modelInstance.save({ transaction });
    }
}
