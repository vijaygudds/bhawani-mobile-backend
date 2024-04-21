import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';

@Injectable()
export class SendPartnerOTP extends BaseHook {
    priority = 1;

    async execute(
        previousData: any,
        transaction: any,
        originalData: any,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<any> {
        return previousData;
    }
}
