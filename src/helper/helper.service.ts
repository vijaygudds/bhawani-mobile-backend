import { Injectable } from '@nestjs/common';
import {
    RECURRING_MODE_DAILY,
    RECURRING_MODE_HALF_YEARLY,
    RECURRING_MODE_MONTHLY,
    RECURRING_MODE_QUARTERLY,
    RECURRING_MODE_YEARLY,
} from '../dto/constants';
import { MyDate } from './my-date';
import { format } from 'date-fns';

import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class HelperService {
    private defaultDateInstance: MyDate | null = null;

    addPremiumModeInterval(date: MyDate, premiumMode: string): MyDate {
        const dateSystem = date;
        switch (premiumMode) {
            case RECURRING_MODE_YEARLY:
                return dateSystem.addYears(1);
            case RECURRING_MODE_HALF_YEARLY:
                return dateSystem.addMonths(6);
            case RECURRING_MODE_QUARTERLY:
                return dateSystem.addMonths(3);
            case RECURRING_MODE_MONTHLY:
                return dateSystem.addMonths(1);
            case RECURRING_MODE_DAILY:
                return dateSystem.addDays(1);
            default:
                throw new Error('Invalid Premium Mode');
        }
    }

    dateSystem(dateInput: Date | string | undefined = undefined): MyDate {
        if (!dateInput) {
            if (!this.defaultDateInstance) {
                const nowUtc = new Date();

                // Convert to IST (UTC+5:30)
                const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
                const istDate = new Date(nowUtc.getTime() + istOffset);
                this.defaultDateInstance = new MyDate(
                    format(istDate, 'yyyy-MM-dd'),
                );
            }
            return this.defaultDateInstance;
        }
        return new MyDate(dateInput);
    }

    generateUUID(): string {
        return uuidv4();
    }
}
