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

    @Cron('01 21 * * *', {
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
    @Cron('05 09 * * *', {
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
                    // const tempId = '1007330999452649033';
                    const tempId = '1007743343554025488';
                    const dueDate = new MyDate(p.DueDate).toStringFormatDate(
                        true,
                    );
                    const apiRequest = 'Unicode';
                    const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
                    // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                    // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
                    const msg = `प्रिय सदस्य, आपका ${p.Amount} रुपये की क़िस्त ${dueDate} दिनांक को ${p.AccountNumber} खाते के लिए देय है, कृपया पेनल्टी से बचने के लिए समय पर भुगतान करें। प्रेषक:- भवानी क्रेडिट को-ऑपरेटिव सोसाइटी लिमिटेड +91 9509619500`;
                    const sendSMS = await this.smsService.sendMessage(
                        phoneNumber,
                        msg,
                        tempId,
                        apiRequest,
                    );
                    console.log('sendSMS => ', sendSMS);
                }
            }
            // if (isDry) {
            //     console.log('premiums', premiums);
            //     return premiums;
            //     throw new Error('test');
            // } else {
            //     let count = 0; // Initialize counter
            //     for (const p of premiums) {
            //         if (count >= 1) break; // Stop the loop after 2 iterations
            //         console.log('premium', p);
            //         // const tempId = '1007330999452649033';
            //         const tempId = '1007743343554025488';
            //         const dueDate = new MyDate(p.DueDate).toStringFormatDate(
            //             true,
            //         );
            //         const apiRequest = 'Unicode';
            //         const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
            //         // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
            //         const msg = `प्रिय सदस्य, आपका ${p.Amount} रुपये की क़िस्त ${dueDate} दिनांक को ${p.AccountNumber} खाते के लिए देय है, कृपया पेनल्टी से बचने के लिए समय पर भुगतान करें। प्रेषक:- भवानी क्रेडिट को-ऑपरेटिव सोसाइटी लिमिटेड +91 9509619500`;
            //         const sendSMS = await this.smsService.sendMessage(
            //             phoneNumber,
            //             msg,
            //             tempId,
            //             apiRequest,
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
    @Cron('06 09 * * *', {
        name: 'member-deposit-emi-due-sms',
        timeZone: 'Asia/Kolkata',
    })
    async handleDepositEmiDueSmsCron(@Query('dry') isDry: boolean) {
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
            const premiums =
                (await this.memberService.getDepositEmiDueList()) as any;

            if (isDry) {
                console.log('premiums', premiums);
                return premiums;
                // throw new Error('re');
            } else {
                for (const p of premiums) {
                    // const tempId = '1007330999452649033';
                    const tempId = '1007188369066897618';
                    const dueDate = new MyDate(p.DueDate).toStringFormatDate(
                        true,
                    );
                    const apiRequest = 'Unicode';
                    const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
                    const msg = `प्रिय सदस्य, आपका ${p.Amount} रुपये की क़िस्त ${dueDate} दिनांक को ${p.AccountNumber} खाते के लिए देय है, कृपया समय पर भुगतान करें। प्रेषक:- भवानी क्रेडिट को-ऑपरेटिव सोसाइटी लिमिटेड +91 9509619500`;
                    // const msg = `प्रिय सदस्य, आपका ${p.Amount} रुपये की क़िस्त ${dueDate} दिनांक को ${p.AccountNumber} खाते के लिए देय है, कृपया पेनल्टी से बचने के लिए समय पर भुगतान करें। प्रेषक:- भवानी क्रेडिट को-ऑपरेटिव सोसाइटी लिमिटेड +91 9509619500`;
                    const sendSMS = await this.smsService.sendMessage(
                        phoneNumber,
                        msg,
                        tempId,
                        apiRequest,
                    );
                    console.log('sendSMS => ', sendSMS);
                }
            }
            // if (isDry) {
            //     console.log('premiums', premiums);
            //     return premiums;
            //     throw new Error('test');
            // } else {
            //     let count = 0; // Initialize counter
            //     for (const p of premiums) {
            //         if (count >= 1) break; // Stop the loop after 2 iterations
            //         console.log('premium', p);
            //         // const tempId = '1007330999452649033';
            //         const tempId = '1007743343554025488';
            //         const dueDate = new MyDate(p.DueDate).toStringFormatDate(
            //             true,
            //         );
            //         const apiRequest = 'Unicode';
            //         const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
            //         // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
            //         const msg = `प्रिय सदस्य, आपका ${p.Amount} रुपये की क़िस्त ${dueDate} दिनांक को ${p.AccountNumber} खाते के लिए देय है, कृपया पेनल्टी से बचने के लिए समय पर भुगतान करें। प्रेषक:- भवानी क्रेडिट को-ऑपरेटिव सोसाइटी लिमिटेड +91 9509619500`;
            //         const sendSMS = await this.smsService.sendMessage(
            //             phoneNumber,
            //             msg,
            //             tempId,
            //             apiRequest,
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
    @Cron('50 17 1 * *', {
        name: 'member-overdue-emi-sms',
        timeZone: 'Asia/Kolkata',
    })
    async handleOverDueEmiSmsCron(@Query('dry') isDry: boolean) {
        // async handleOverDueEmiSmsCron(isDry: boolean = false) {
        // Wrap the entire cron job execution in cls.run()
        // throw new Error('vjljdfks');
        await this.cls.run(async () => {
            const cronUser: Partial<UserDTO> = {
                id: 523,
                username: 'cron',
                branch_id: 1,
                workingDate: this.helperService.dateSystem(),
            };
            this.cls.set('user', cronUser);
            // isDry = true;
            console.log('isDry', isDry);
            const premiums =
                (await this.memberService.getOverDueEmiList()) as any;

            if (isDry) {
                // console.log('premiums', premiums);
                return premiums;
            } else {
                for (const p of premiums) {
                    const tempId = '1007557191509705019';
                    const apiRequest = 'Unicode';
                    const currentDate =
                        cronUser.workingDate.toStringFormatDate(true);
                    const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
                    const msg = `प्रिय मेंबर आपके खाता संख्या ${p.AccountNumber} में आज दिनांक ${currentDate} तक ${p.overdue_count} क़िस्त बकाया हो चुकी है तुरंत जमा करवाए ! From:- BCCS LTD.
`;
                    const sendSMS = await this.smsService.sendMessage(
                        phoneNumber,
                        msg,
                        tempId,
                        apiRequest,
                    );
                    console.log('sendSMS => ', sendSMS);
                }
            }
            //             if (isDry) {
            //                 console.log('ye Dry hai ');
            //                 // console.log('premiums', premiums);
            //                 // return premiums;
            //             } else {
            //                 // throw new Error('nhi hai ');
            //                 let count = 0; // Initialize counter
            //                 for (const p of premiums) {
            //                     console.log('p.member_no', p.member_no);
            //                     console.log('p.AccountNumber', p.AccountNumber);
            //                     console.log('p.PhoneNos', p.PhoneNos);
            //                     if (count >= 2) break; // Stop the loop after 2 iterations

            //                     const tempId = '1007557191509705019';
            //                     const apiRequest = 'Unicode';
            //                     // const dueDate = new MyDate(p.DueDate).toStringFormatDate(
            //                     //     true,
            //                     // );
            //                     const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
            //                     // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
            //                     const msg = `प्रिय मेंबर आपके खाता संख्या ${
            //                         p.AccountNumber
            //                     } में आज दिनांक ${cronUser.workingDate.toStringFormatDate(
            //                         true,
            //                     )} तक ${
            //                         p.overdue_count
            //                     } क़िस्त बकाया हो चुकी है तुरंत जमा करवाए ! From:- BCCS LTD.
            // `;

            //                     // const msg = `प्रिय मेंबर आपके खाता संख्या ${
            //                     //     p.AccountNumber
            //                     // } में आज दिनांक ${cronUser.workingDate.toString(
            //                     //     false,
            //                     // )} तक ${
            //                     //     p.overdue_count
            //                     // } क़िस्त बकाया हो चुकी है तुरंत जमा करवाए ! From:- BCCS LTD.`;
            //                     const sendSMS = await this.smsService.sendMessage(
            //                         phoneNumber,
            //                         msg,
            //                         tempId,
            //                         apiRequest,
            //                     );
            //                     console.log('sendSMS => ', sendSMS);

            //                     count++; // Increment the counter after each iteration
            //                 }
            //             }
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

    // @Cron('56 14 * * *', {
    //     name: 'member-time-overdue-emi-sms',
    //     timeZone: 'Asia/Kolkata',
    // })
    // async handleTimeOverDueEmiSmsCron(@Query('dry') isDry: boolean) {
    //     // Wrap the entire cron job execution in cls.run()
    //     await this.cls.run(async () => {
    //         // const autoClosing = this.configService.get<string>('AUTO_CLOSING');
    //         // console.log('autoClosing=> ', autoClosing);
    //         // if (!autoClosing) return;
    //         isDry = true;
    //         const cronUser: Partial<UserDTO> = {
    //             id: 523,
    //             username: 'cron',
    //             branch_id: 1,
    //             workingDate: this.helperService.dateSystem(),
    //         };
    //         this.cls.set('user', cronUser);
    //         // isDry = true;
    //         console.log('isDry', isDry);
    //         const premiums =
    //             (await this.memberService.getTimeOverDueEmiList()) as any;

    //         if (isDry) {
    //             console.log('premiums', premiums);
    //             return premiums;
    //         } else {
    //             for (const p of premiums) {
    //                 const tempId = '1007330999452649033';
    //                 const dueDate = new MyDate(p.DueDate).toStringFormatDate(
    //                     true,
    //                 );
    //                 const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
    //                 // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
    //                 const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
    //                 // const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${p.DueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;
    //                 const sendSMS = await this.smsService.sendMessage(
    //                     phoneNumber,
    //                     msg,
    //                     tempId,
    //                 );
    //                 console.log('sendSMS => ', sendSMS);
    //             }
    //         }
    //         // if (isDry) {
    //         //     console.log('premiums', premiums);
    //         //     return premiums;
    //         // } else {
    //         //     let count = 0; // Initialize counter
    //         //     for (const p of premiums) {
    //         //         if (count >= 1) break; // Stop the loop after 2 iterations

    //         //         const tempId = '1007330999452649033';
    //         //         const dueDate = new MyDate(p.DueDate).toStringFormatDate(
    //         //             true,
    //         //         );
    //         //         const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
    //         //         const msg = `Dear Member, Your premium of INR ${p.Amount} is due on dated ${dueDate} for account ${p.AccountNumber}, Please pay on time to avoid penalties. From:- Bhawani Credit Co-Operative Society Ltd. +91 9509619500`;

    //         //         const sendSMS = await this.smsService.sendMessage(
    //         //             phoneNumber,
    //         //             msg,
    //         //             tempId,
    //         //         );
    //         //         console.log('sendSMS => ', sendSMS);

    //         //         count++; // Increment the counter after each iteration
    //         //     }
    //         // }
    //         console.log('cronUser=> ', cronUser);
    //         console.log(
    //             'current datetime',
    //             cronUser.workingDate.toString(false),
    //         );
    //         console.log(
    //             'current data time=> ',
    //             new Date().toLocaleTimeString(),
    //         );
    //     });
    // }
    @Cron('25 08 * * *', {
        name: 'member-rd-account-last-emi-sms',
        timeZone: 'Asia/Kolkata',
    })
    async handleRDLastEmiSmsCron(@Query('dry') isDry: boolean) {
        // Wrap the entire cron job execution in cls.run()
        await this.cls.run(async () => {
            // isDry = true;
            const cronUser: Partial<UserDTO> = {
                id: 523,
                username: 'cron',
                branch_id: 1,
                workingDate: this.helperService.dateSystem(),
            };
            this.cls.set('user', cronUser);
            // isDry = true;
            console.log('isDry', isDry);
            const premiums =
                (await this.memberService.getRDLastEmiList()) as any;

            if (isDry) {
                console.log('premiums', premiums);
                return premiums;
            } else {
                for (const p of premiums) {
                    const tempId = '1007533399276386284';
                    const apiRequest = 'Unicode';
                    const lastDueDate = new MyDate(
                        p.last_due_date,
                    ).toStringFormatDate(true);
                    const phoneNumber = p.PhoneNos.split(',')[0].split('/')[0];
                    const msg = `प्रिय सदस्य आपकी आरडी खाता संख्या ${p.AccountNumber} की अंतिम क़िस्त की दिनांक ${lastDueDate} से पूर्व सारी क़िस्त जमा नहीं होने पर ब्याज में भरी नुकसान होगा! अतः उक्त दिनांक से पूर्व बकाया ${p.overdue_count} क़िस्त जमा करावे ! From:- BCCS LTD.
`;
                    const sendSMS = await this.smsService.sendMessage(
                        phoneNumber,
                        msg,
                        tempId,
                        apiRequest,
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
