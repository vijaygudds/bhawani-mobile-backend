import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs'; // Assuming you're using ConfigModule for configuration

@Injectable()
export class SmsService {
    constructor(
        private httpService: HttpService,
        private configService: ConfigService, // Use ConfigService to access application config
    ) {}

    async sendMessage(no: string, msg: string): Promise<any> {
        const sendSms = this.configService.get<boolean>('SEND_SMS', true);
        if (!sendSms) {
            console.log(`${no} ${msg}`);
            return `${no} ${msg}<br/>`; // Just for demonstration, in real scenario you might not want to return this.
        }

        const msgEncoded = encodeURIComponent(msg);
        const password = encodeURIComponent(
            this.configService.get<string>('SMS_PASSWORD'),
        );
        const user = this.configService.get<string>('SMS_USER');
        const senderId = this.configService.get<string>('SMS_SENDER_ID');

        const url = `http://cloud.smsindiahub.in/vendorsms/pushsms.aspx?user=${user}&password=${password}&msisdn=${no}&sid=${senderId}&msg=${msgEncoded}&fl=0&gwid=2`;

        // Using HttpService to make the GET request
        try {
            const response = await firstValueFrom(this.httpService.get(url));
            return response.data; // Or handle the response as needed
        } catch (error) {
            // Handle error
            console.error(error);
            throw new Error('Failed to send SMS');
        }
    }
}
