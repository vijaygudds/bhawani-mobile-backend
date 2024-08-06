import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { SmsService } from 'src/sms/sms.service';

@Injectable()
export class AfterActionSendSMS extends BaseHook {
    priority = 3;

    constructor(private smsService: SmsService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<DefaultAccount>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log('previousData SMSMdfljdl', previousData.data);
        const tempId = '1007388204835476197';
        const msg = `Dear Member, Your account ${
            previousData.modelInstance.AccountNumber
        } has been opened with amount ${
            previousData.data.Amount
        } on dated ${previousData.user.workingDate.toString()} From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;

        const sendSMS = await this.smsService.sendMessageToMember(
            previousData.modelInstance.member_id,
            msg,
            tempId,
        );
        console.log('sendSMS => ', sendSMS);
        // throw new Error('jflskdfjslfj');

        return previousData;
    }
}
