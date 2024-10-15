import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BhawaniQnatkControllerService } from './bhawani-qnatk-controller.service';
import { SmsService } from './sms/sms.service';

@Injectable()
export class AppService {
    constructor(
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
        private smsService: SmsService,
    ) {}

    getHello(): string {
        return 'Hello World!';
    }

    @Cron('10 12 * * *', {
        name: 'closing-cron',
        timeZone: 'Asia/Kolkata',
    })
    async handleCron() {
        const tempId = '1007739651839230196';
        const phoneNo = '9509619520';
        const msg = `Dear Member, Your account ${phoneNo} has been credited with amount 250 on 2024-10-15 From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
        const sendSMS = this.smsService.sendMessage(phoneNo, msg, tempId);
        console.log('sendSMS from app service testing only=> ', sendSMS);
        console.log('current data time=> ', new Date().toLocaleTimeString());
    }
}
