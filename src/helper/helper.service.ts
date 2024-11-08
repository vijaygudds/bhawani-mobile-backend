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

    private adjustDateToMonthEnd(originalDay: number, date: MyDate): MyDate {
        const lastDayOfTargetMonth = date.lastDateOfMonth().getDateOfMonth();
        const targetDay = Math.min(originalDay, lastDayOfTargetMonth);

        return new MyDate(
            new Date(date.getFullYear(), date.getMonth(), targetDay),
        );
    }

    addPremiumModeInterval(
        date: MyDate,
        premiumMode: string,
        originalDay?: number,
    ): MyDate {
        const dateSystem = date;
        let newDate: MyDate;

        switch (premiumMode) {
            case RECURRING_MODE_YEARLY:
                newDate = dateSystem.addYears(1);
                break;
            case RECURRING_MODE_HALF_YEARLY:
                newDate = dateSystem.addMonths(6);
                break;
            case RECURRING_MODE_QUARTERLY:
                newDate = dateSystem.addMonths(3);
                break;
            case RECURRING_MODE_MONTHLY:
                newDate = dateSystem.addMonths(1);
                break;
            case RECURRING_MODE_DAILY:
                return dateSystem.addDays(1);
            default:
                throw new Error('Invalid Premium Mode');
        }

        // If originalDay is provided, adjust the date to respect the original day or month end
        if (originalDay) {
            return this.adjustDateToMonthEnd(originalDay, newDate);
        }

        return newDate;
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
