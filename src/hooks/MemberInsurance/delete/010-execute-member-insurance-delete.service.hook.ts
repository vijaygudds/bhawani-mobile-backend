import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op, Transaction } from 'sequelize';
import { MemberInsurance } from 'src/models/MemberInsurance';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeleteMemberInsuranceRecord extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(MemberInsurance)
        private insuranceModel: typeof MemberInsurance,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<any>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        // throw new Error('delete member insurance record');
        const insurance = await this.insuranceModel.findOne({
            where: {
                accounts_id: previousData.modelInstance.accounts_id,
                id: {
                    [Op.ne]: previousData.modelInstance.id,
                },
            },
            transaction,
        });
        if (insurance) {
            insurance.is_renew = false;
            await insurance.save({ transaction });
        }

        console.log('delete insurance record', insurance);
        // throw new Error('delete member insurance record');

        await previousData.modelInstance.destroy({
            transaction,
        });
        return previousData;
    }
}
