import { Controller, Get, Query } from '@nestjs/common';
import { AppService } from './app.service';

@Controller()
export class AppController {
    constructor(private readonly appService: AppService) {}

    @Get()
    getHello(): string {
        return this.appService.getHello();
    }
    // @Get('member-deposit-emi-due-sms')
    // async triggerDepositEmiDueSms(@Query('dry') isDry: string) {
    //     const dryRun = isDry === 'true';
    //     const data = await this.appService.handleDepositEmiDueSmsCron(dryRun);
    //     return data; // ye browser me JSON dikhayega
    // }
    // @Get('member-emi-due-sms')
    // async triggerEmiDueSms(@Query('dry') isDry: string) {
    //     const dryRun = isDry === 'true';
    //     const data = await this.appService.handleEmiDueSmsCron(dryRun);
    //     return data; // ye browser me JSON dikhayega
    // }
    // @Get('overdue')
    // async overDueCron(): Promise<any> {
    //     return await this.appService.handleOverDueEmiSmsCron(false);
    // }
}
