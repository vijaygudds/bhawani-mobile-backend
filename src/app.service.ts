import { Injectable, Query } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BhawaniQnatkControllerService } from './bhawani-qnatk-controller.service';
import { HelperService } from './helper/helper.service';
import { UserDTO } from './dto/user-token.dto';
import { ConfigService } from '@nestjs/config';
import { ClsService } from 'nestjs-cls';
import { MemberService } from './member/member.service';
import { SmsService } from './sms/sms.service';
import { MyDate } from './helper/my-date';

@Injectable()
export class AppService {
    constructor(
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
        private readonly helperService: HelperService,
        private readonly configService: ConfigService,
        private readonly cls: ClsService,
        private readonly memberService: MemberService,
        private smsService: SmsService,
    ) {}

    getHello(): string {
        return 'Hello World!';
    }

    @Cron('40 22 * * *', {
        name: 'closing-cron',
        timeZone: 'Asia/Kolkata',
    })
    async handleCron() {
        // Wrap the entire cron job execution in cls.run()
        await this.cls.run(async () => {
            const autoClosing = this.configService.get<string>('AUTO_CLOSING');
            console.log('autoClosing=> ', autoClosing);
            if (!autoClosing) return;

            const cronUser: Partial<UserDTO> = {
                id: 523,
                username: 'cron',
                branch_id: 1,
                workingDate: this.helperService.dateSystem(),
            };
            this.cls.set('user', cronUser);

            await this.bhawaniQnatkControllerService.executeAction(
                'Closing',
                'closing',
                {},
                cronUser,
                true,
            );
            console.log('cronUser=> ', cronUser);
            console.log(
                'current datetime',
                cronUser.workingDate.toString(false),
            );
            console.log(
                'current data time=> ',
                new Date().toLocaleTimeString(),
            );
        });
    }
    @Cron('05 9 * * *', {
        name: 'member-emi-due-sms',
        timeZone: 'Asia/Kolkata',
    })
    async handleEmiDueSmsCron(@Query('dry') isDry: boolean) {
        // Wrap the entire cron job execution in cls.run()
        await this.cls.run(async () => {
            // const autoClosing = this.configService.get<string>('AUTO_CLOSING');
            // console.log('autoClosing=> ', autoClosing);
            // if (!autoClosing) return;

            const cronUser: Partial<UserDTO> = {
                id: 523,
                username: 'cron',
                branch_id: 1,
                workingDate: this.helperService.dateSystem(),
            };
            this.cls.set('user', cronUser);
            // isDry = true;
            console.log('isDry', isDry);
            const premiums = (await this.memberService.getEmiDueList()) as any;

            if (isDry) {
                console.log('premiums', premiums);
                return premiums;
            } else {
                for (const p of premiums) {
                    const tempId = '1007330999452649033';
                    const dueDate = new MyDate(p.DueDate).toStringFormatDate(
                        true,
                    );
                    const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
                    // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                    const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                    // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                    const sendSMS = await this.smsService.sendMessage(
                        phoneNumber,
                        msg,
                        tempId,
                    );
                    console.log('sendSMS => ', sendSMS);
                }
            }
            // if (isDry) {
            //     console.log('premiums', premiums);
            //     return premiums;
            // } else {
            //     let count = 0; // Initialize counter
            //     for (const p of premiums) {
            //         if (count >= 1) break; // Stop the loop after 2 iterations

            //         const tempId = '1007330999452649033';
            //         const dueDate = new MyDate(p.DueDate).toStringFormatDate(
            //             true,
            //         );
            //         const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
            //         const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;

            //         const sendSMS = await this.smsService.sendMessage(
            //             phoneNumber,
            //             msg,
            //             tempId,
            //         );
            //         console.log('sendSMS => ', sendSMS);

            //         count++; // Increment the counter after each iteration
            //     }
            // }
            console.log('cronUser=> ', cronUser);
            console.log(
                'current datetime',
                cronUser.workingDate.toString(false),
            );
            console.log(
                'current data time=> ',
                new Date().toLocaleTimeString(),
            );
        });
    }
}
