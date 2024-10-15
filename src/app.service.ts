import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { BhawaniQnatkControllerService } from './bhawani-qnatk-controller.service';
import { HelperService } from './helper/helper.service';
import { UserDTO } from './dto/user-token.dto';
import { ConfigService } from '@nestjs/config';
import { ClsService } from 'nestjs-cls';

@Injectable()
export class AppService {
    constructor(
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
        private readonly helperService: HelperService,
        private readonly configService: ConfigService,
        private readonly cls: ClsService,
    ) {}

    getHello(): string {
        return 'Hello World!';
    }

    @Cron('39 16 * * *', {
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
}
