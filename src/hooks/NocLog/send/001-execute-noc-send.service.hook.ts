import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { HookNames } from 'src/dto/Hooks';
import NocLog from 'src/models/NocLog';
import { ActionExecuteParams, Hook, HookInterface } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Op } from 'sequelize';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class ExecuteNOCSendHook extends BaseHook {
    priority = 1;
    constructor(@InjectModel(NocLog) private nocModel: typeof NocLog) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<NocLog>,
        transaction: any,
    ): Promise<any> {
        console.log('Send NOc', previousData);

        // Update the model instance
        previousData.modelInstance.received_narration =
            previousData.data.received_narration;
        previousData.modelInstance.received_at = previousData.data.received_at;
        previousData.modelInstance.received_by_id =
            previousData.data.received_by_id;
        previousData.modelInstance.send_at =
            previousData.user.workingDate.toString();
        previousData.modelInstance.send_narration =
            previousData.data.send_narration;
        previousData.modelInstance.is_dispatch_to_customer =
            previousData.data.is_dispatch_to_customer;
        previousData.modelInstance.dispatch_narration =
            previousData.data.dispatch_narration;
        previousData.modelInstance.is_noc_not_made =
            previousData.data.is_noc_not_made;
        previousData.modelInstance.noc_not_made_due_to =
            previousData.data.noc_not_made_due_to;
        previousData.modelInstance.is_noc_hold = previousData.data.is_noc_hold;
        previousData.modelInstance.noc_hold_due_to =
            previousData.data.noc_hold_due_to;
        previousData.modelInstance.created_by_id =
            previousData.data.created_by_id;
        previousData.modelInstance.to_branch_id =
            previousData.data.to_branch_id;

        // Only assign dispatch number if it doesn't already exist
        if (!previousData.modelInstance.dispatchNumber) {
            // Get current financial year
            // const currentWorkingDate = new MyDate(
            //     previousData.user.workingDate,
            // );
            // const currentFinancialYear =
            //     currentWorkingDate.getFinancialYearString(); // e.g., "2023-2024"

            // // Get the financial year dates
            // const financialYearDates =
            //     currentWorkingDate.getFinancialYear('both');
            // const fyStartDate = financialYearDates.startDate;
            // const fyEndDate = financialYearDates.endDate + ' 23:59:59';
            // ✅ Fix: NOC ki created_at (27-03-2026) → correct FY se lookup
            const nocCreatedDate = new MyDate(
                previousData.modelInstance.created_at,
            );
            console.log('nocCreatedDate', nocCreatedDate);
            const financialYearDates = nocCreatedDate.getFinancialYear('both');
            const fyStartDate = financialYearDates.startDate;
            const fyEndDate = financialYearDates.endDate + ' 23:59:59';
            // Find the last dispatch number in the current financial year
            const lastNocInFY = await this.nocModel.findOne({
                where: {
                    created_at: {
                        [Op.between]: [fyStartDate, fyEndDate],
                    },
                    dispatchNumber: {
                        [Op.ne]: null,
                    },
                },
                order: [['dispatchNumber', 'DESC']],
                transaction,
            });
            // Calculate new dispatch number
            const newDispatchNumber = lastNocInFY
                ? lastNocInFY.dispatchNumber + 1
                : 1;

            console.log('lastNocInFY', lastNocInFY);
            console.log('newDispatchNumber', newDispatchNumber);
            // throw new Error('etst');
            // Set the new dispatch number
            previousData.modelInstance.dispatchNumber = newDispatchNumber;
        }

        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
