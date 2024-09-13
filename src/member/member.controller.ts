import { Controller, Get, Param, Query } from '@nestjs/common';
import { MemberService } from './member.service';
import { SmsService } from 'src/sms/sms.service';

@Controller('member')
export class MemberController {
    constructor(
        private readonly memberService: MemberService,
        private smsService: SmsService,
    ) {}

    @Get('emi-sms')
    async getEmiDueList(@Query('dry') isDry: boolean) {
        // console.log('isDry', isDry);
        const premiums = (await this.memberService.getEmiDueList()) as any;

        if (isDry) {
            return premiums;
        } else {
            for (const p of premiums) {
                const tempId = '1007330999452649033';
                const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
                // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                const sendSMS = await this.smsService.sendMessage(
                    phoneNumber,
                    msg,
                    tempId,
                );
                console.log('sendSMS => ', sendSMS);
            }
        }
    }
}
