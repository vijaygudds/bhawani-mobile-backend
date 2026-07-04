import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { SmsService } from 'src/sms/sms.service';
import NocLog from 'src/models/NocLog';
import { MyDate } from 'src/helper/my-date';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { Member } from 'src/models/Member';

@Injectable()
export class AfterActionSendSMS extends BaseHook {
    priority = 3;

    constructor(
        @InjectModel(LoanAccount) private account: typeof LoanAccount,
        @InjectModel(Member) private member: typeof Member,
        private smsService: SmsService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<NocLog>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log('previousData DATA NOC', previousData.data);
        console.log('NOC MODEL', previousData.modelInstance);
        // const nocMember = await this.member.findOne({
        //     where: { id: nocAccount.member_id },
        //     transaction,
        // });
        const NocSendDate = new MyDate(
            previousData.modelInstance.received_at,
        ).toStringFormatDate(true);
        const nocAccount = await this.account.findOne({
            where: { id: previousData.modelInstance.accounts_id },
            transaction,
        });
        console.log('NocAccount', nocAccount.AccountNumber);
        // console.log('NocMember', nocMember.name);
        // console.log('NocMember phone', nocMember.PhoneNos);
        console.log('NocSendDate', NocSendDate);
        console.log(
            'previousData.user.workingDate',
            previousData.user.workingDate,
        );
        // throw new Error('NOC SMS');
        // if (
        //     previousData.modelInstance.send_at !== previousData.user.workingDate
        // )
        // return previousData;
        const tempId = '1007542442003393750';
        const apiRequest = 'Unicode';
        const msg = `प्रिय सदस्य, BCCS Ltd. द्वारा आपकी NOC दिनांक ${NocSendDate} को जारी कर दी गई है। जारी दिनांक से 1 माह के भीतर NOC प्राप्त करें। 3 माह पश्चात ₹500 + GST शुल्क देय होगा। अधिक समय होने पर पॉलिसी अनुसार शुल्क लागू रहेगा। सहायता: 9509619462
`;
        // const msg = `Dear Member, Your account ${
        //     previousData.modelInstance.AccountNumber
        // } has been credited with amount ${
        //     previousData.data.Amount
        // } on ${previousData.user.workingDate.toString()} From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
        const sendSMS = this.smsService.sendMessageToMember(
            nocAccount?.member_id,
            msg,
            tempId,
            apiRequest,
        );
        console.log('sendSMS => ', sendSMS);
        // throw new Error('jflskdfjslfj');

        return previousData;
    }
}
