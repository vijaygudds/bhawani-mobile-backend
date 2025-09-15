import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { SmsService } from 'src/sms/sms.service';
import { MyDate } from 'src/helper/my-date';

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
        const openingCr =
            parseFloat(previousData.modelInstance.OpeningBalanceCr) || 0;
        const openingDr =
            parseFloat(previousData.modelInstance.OpeningBalanceDr) || 0;
        const currentCr = previousData.modelInstance.CurrentBalanceCr;
        const currentDr = previousData.modelInstance.CurrentBalanceDr;
        const balance = (currentCr + openingCr - currentDr + openingDr).toFixed(
            3,
        );
        const CurrentDate = new MyDate(
            previousData.user.workingDate,
        ).toStringFormatDate();
        console.log('CurrentDate => ', CurrentDate);
        console.log('balance => ', balance);
        // const tempId = '1007739651839230196';
        // const msg = `Dear Member, Your account ${
        //     previousData.modelInstance.AccountNumber
        // } has been credited with amount ${
        //     previousData.data.Amount
        // } on ${previousData.user.workingDate.toString()} From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
        // const tempId = '1007294091872141895';
        const tempId = '1007386078535974211';
        const apiRequest = 'Unicode';
        // const msg = `प्रिय सदस्य, आपके खाते ${previousData.modelInstance.AccountNumber} से दिनांक ${CurrentDate} को ${previousData.data.Amount}/- की राशि निकासी की गई है।शेष राशि ${balance}/- BCCS - LTD +91 9509619500`;
        const msg = `प्रिय सदस्य, आपके खाते ${previousData.modelInstance.AccountNumber} में दिनांक ${CurrentDate} को ${previousData.data.Amount}/- की राशि जमा कर दी गई है। अकाउंट बैलेंस ${balance}/- BCCS LTD.-9509619500`;
        const sendSMS = this.smsService.sendMessageToMember(
            previousData.modelInstance.member_id,
            msg,
            tempId,
            apiRequest,
        );
        console.log('sendSMS => ', sendSMS);
        // throw new Error('jflskdfjslfj');

        return previousData;
    }
}
