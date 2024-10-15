import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BhawaniQnatkControllerService } from './bhawani-qnatk-controller.service';

@Injectable()
export class AppService {
    constructor(
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
    ) {}

    getHello(): string {
        return 'Hello World!';
    }

    @Cron('55 11 * * *', {
        name: 'closing-cron',
        timeZone: 'Asia/Kolkata',
    })
    async handleCron() {
        console.log('current data time=> ', new Date().toLocaleTimeString());
    }
}
