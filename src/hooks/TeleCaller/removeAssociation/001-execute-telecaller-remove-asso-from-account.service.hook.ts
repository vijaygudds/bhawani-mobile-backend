import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import TeleCallerAccountHistory from 'src/models/TeleCallerAccountHistory';

@Injectable()
export class ExecuteRemoveTeleCallerFromAssociateAccountForTeleCaller extends BaseHook {
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(TeleCallerAccountHistory)
        private historyModel: typeof TeleCallerAccountHistory,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<TeleCallerAccountHistory>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('TeleCaller previous data:', previousData.data);
        // throw new Error('TeleCaller Associated Data');
        const associateAccount = await this.accountModel.findAll({
            where: {
                telecaller_id: previousData.data.id,
            },
            transaction,
        });
        for (const account of associateAccount) {
            const exitingAssociation = await this.historyModel.findOne({
                where: {
                    account_id: account.id,
                    from_date: { [Op.ne]: null },
                    telecaller_id: previousData.data.id,
                    final_to_date: null,
                },
                transaction,
            });
            if (exitingAssociation) {
                exitingAssociation.final_to_date =
                    previousData.user.workingDate.toString(false);
                await exitingAssociation.save({ transaction });
            }
            account.telecaller_id = 0;
            await account.save({ transaction });
        }
        return previousData;
    }
}
