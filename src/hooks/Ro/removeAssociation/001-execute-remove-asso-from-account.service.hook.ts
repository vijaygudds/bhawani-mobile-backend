import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import TeleCaller from 'src/models/TeleCaller';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import Ro from 'src/models/Ro';
import Premium from 'src/models/Premium';

@Injectable()
export class ExecuteRemoveRoFromAssociateAccountForRo extends BaseHook {
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(RoAccountAssociation)
        private roAccountAssociationModel: typeof RoAccountAssociation,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<TeleCaller>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('RO previous data:', previousData);
        // throw new Error('RO Associated Data');
        const associateAccount = await this.accountModel.findAll({
            where: { mo_id: previousData.data.ro_id },
            transaction,
        });
        for (const account of associateAccount) {
            const exitingAssociation =
                await this.roAccountAssociationModel.findOne({
                    where: {
                        account_id: account.id,
                        from_date: { [Op.ne]: null },
                        mo_id: previousData.data.ro_id,
                        _to_date: null,
                    },
                    transaction,
                });
            if (exitingAssociation) {
                console.log(
                    'exitingAssociation ==================>>>>>>>>>>>>>>>>>>. ',
                    exitingAssociation,
                );
                exitingAssociation._to_date =
                    previousData.user.workingDate(false);
                await exitingAssociation.save({ transaction });
            }
            account.mo_id = 0;
            await account.save({ transaction });
        }
        return previousData;
    }
}
