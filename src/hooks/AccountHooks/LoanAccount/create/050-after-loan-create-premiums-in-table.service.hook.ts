import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { UserDTO } from '../../../../dto/user-token.dto';
import { Dealer } from 'src/models/Dealer';
import Premium from 'src/models/Premium';
import { REDUCING_RATE } from 'src/dto/constants';
import { HelperService } from '../../../../helper/helper.service';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class DoEntryInPremiumsInTableOnLoanAccountCreate extends BaseHook {
    priority = 2;

    constructor(
        @InjectModel(Dealer)
        private dealerModel: typeof Dealer,
        private helperService: HelperService,
        @InjectModel(Premium) private premiumModel: typeof Premium,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // console.log(
        //     'Entering Guarantors data => ',
        //     previousData.data.extra_info.guarantors,
        // );
        console.log('In Premium Create');
        previousData.data = await this._validateData(
            previousData.data,
            PendingLoanAccountCreateDataDTO,
        );

        // take dateSystem (only day ) from extra_info.emi_start_date if given if not
        // take dateSystem from dealer.dealer_monthly_date (days cooma seperated string) and find which day is greater than today and take that
        // if no dealer.dealer_monthly_date then take today's day

        let applicableDateDay = previousData.data.extra_info.emi_start_date;
        const workingDate = previousData.user.workingDate;
        let month;

        // Compare applicableDateDay with the day of workingDate
        if (applicableDateDay < workingDate.getDateOfMonth()) {
            // If applicableDateDay is smaller than current day, use next month
            month = workingDate.getMonth() + 1;
        } else {
            // If applicableDateDay is greater than or equal to current day, use current month
            month = workingDate.getMonth();
        }

        // Create the new date with the determined month
        let today = new MyDate(
            new Date(workingDate.getFullYear(), month, applicableDateDay),
        );
        console.log('emi_start_date ka today', today);

        console.log(
            'applicableDateDay  previousData.data.extra_info.emi_start_date =>',
            applicableDateDay,
        );
        if (!applicableDateDay) {
            const dealer_id = previousData.modelInstance.dealer_id;
            const dealer = await this.dealerModel.findOne({
                where: { id: dealer_id },
                transaction,
            });
            if (!dealer) throw new Error('Dealer not found');

            if (dealer.dealer_monthly_date) {
                console.log(
                    'dealer.dealer_monthly_date',
                    dealer.dealer_monthly_date,
                );
                const dealerDates = dealer.dealer_monthly_date
                    .split(',')
                    .map(Number);
                console.log('dealerDates ', dealerDates);
                const currentDay =
                    previousData.user.workingDate.getDateOfMonth();
                console.log('Current day value:', currentDay);

                // Find the smallest date that's greater than the current day
                let smallestGreaterDate = Number.MAX_SAFE_INTEGER;
                let smallestDateOverall = Number.MAX_SAFE_INTEGER;

                for (const dealerDate of dealerDates) {
                    // Track smallest date overall
                    if (dealerDate < smallestDateOverall) {
                        smallestDateOverall = dealerDate;
                    }

                    // Track smallest date greater than current day
                    if (
                        dealerDate >= currentDay &&
                        dealerDate <= smallestGreaterDate
                    ) {
                        smallestGreaterDate = dealerDate;
                    }
                }

                // If we found a date greater than current day, use it
                if (smallestGreaterDate !== Number.MAX_SAFE_INTEGER) {
                    applicableDateDay = smallestGreaterDate;
                    console.log(
                        `Found smallest date > current day: ${applicableDateDay}`,
                    );
                }
                // Otherwise use the smallest date overall
                else {
                    applicableDateDay = smallestDateOverall;
                    console.log(
                        `No date > current day found, using smallest date: ${applicableDateDay}`,
                    );
                }

                // let month;

                // Compare applicableDateDay with the day of workingDate
                if (applicableDateDay < workingDate.getDateOfMonth()) {
                    // If applicableDateDay is smaller than current day, use next month
                    month = workingDate.getMonth() + 1;
                } else {
                    // If applicableDateDay is greater than or equal to current day, use current month
                    month = workingDate.getMonth();
                }

                // Create the new date with the determined month
                today = new MyDate(
                    new Date(
                        workingDate.getFullYear(),
                        month,
                        applicableDateDay,
                    ),
                );
            }
        }
        if (!applicableDateDay) {
            applicableDateDay = previousData.user.workingDate.getDateOfMonth();
            // applicableDateDay = new Date().getDate();
            console.log('applicable date day last me ', applicableDateDay);
        }
        // set emi start dateSystem to applicableDateDay for nest month as start dateSystem
        // const today = this.helperService.dateSystem();
        // set emi start dateSystem to applicableDateDay for next month as start dateSystem
        if (!today) {
            today = previousData.user.workingDate;
        }
        console.log('Today (working date):', today.toString());
        // Get premium mode and other required details
        const premiumMode = previousData.modelInstance.scheme_json
            .PremiumMode as string;
        const monthsToAdd = premiumMode === 'HF' ? 6 : 1;

        // First create the next month's date (without specifying day)

        const nextMonth = new Date(
            today.getFullYear(),
            today.getMonth() + monthsToAdd,
            1,
        );
        console.log('Next month (first day):', nextMonth);

        // Get the last day of that month
        const lastDayOfNextMonth = new Date(
            nextMonth.getFullYear(),
            nextMonth.getMonth() + 1,
            0,
        ).getDate();
        console.log('Last day of next month:', lastDayOfNextMonth);

        // Use the smaller of applicableDateDay and lastDayOfNextMonth
        const correctDay = Math.min(applicableDateDay, lastDayOfNextMonth);
        console.log('Correct day for next month:', correctDay);

        // Now create the proper date using dateSystem to handle timezone properly
        let emiStartDate = this.helperService.dateSystem(
            new Date(nextMonth.getFullYear(), nextMonth.getMonth(), correctDay),
        );
        console.log('Initial emiStartDate:', emiStartDate.toString());
        console.log('Initial emiStartDate raw:', emiStartDate.getDate());

        // Check if the difference between emiStartDate and workingDate is less than 30 days
        const daysDifference = emiStartDate.daysDifference(today.getDate());
        console.log('Days difference:', daysDifference);

        // let emiStartDate = this.helperService.dateSystem(
        //     new Date(
        //         today.getFullYear(),
        //         today.getMonth() + 1,
        //         applicableDateDay,
        //     ),
        // );
        console.log('applicableDateDay', applicableDateDay);
        console.log('lastDayOfNextMonth', lastDayOfNextMonth);
        console.log('nextMonth', nextMonth);
        console.log('correctDay', correctDay);
        console.log('today', today);
        console.log('emiStartDate', emiStartDate);

        const rates = previousData.modelInstance.scheme_json.Interest as number;
        const NumberOfPremiums = previousData.modelInstance.scheme_json
            .NumberOfPremiums as number;
        const ReducingOrFlatRate = previousData.modelInstance.scheme_json
            .ReducingOrFlatRate as string;

        // EMI Calculation
        const emi = this.calculateEMI(
            rates,
            NumberOfPremiums,
            previousData.data.Amount,
            ReducingOrFlatRate,
            previousData.modelInstance.account_type,
        );
        console.log(
            'model instancne =>',
            previousData.modelInstance.account_type,
        );
        console.log('DUEDATE =>', emiStartDate.toString());
        // Create premiums based on the premium mode
        for (let i = 0; i < NumberOfPremiums; i++) {
            console.log('premium emiStartDate', emiStartDate);
            if (i > 0) {
                // emiStartDate = this.helperService.addPremiumModeInterval(
                emiStartDate = this.helperService.addPremiumModeIntervalLoan(
                    emiStartDate,
                    premiumMode,
                    applicableDateDay,
                );
            }
            console.log('emiStartDate =>', emiStartDate);
            console.log('premiumMode', premiumMode, typeof premiumMode);
            // throw new Error('loan sl case check ');
            await this.premiumModel.create(
                {
                    account_id: previousData.modelInstance.id,
                    Amount: emi,
                    DueDate: emiStartDate.toString(),
                },
                { transaction },
            );
        }
        console.log('DUEDATE =>', emiStartDate.toString());
        console.log('emiStartDate =>', emiStartDate);
        console.log('applicableDateDay =>', applicableDateDay);
        console.log('NumberOfPremiums => ', NumberOfPremiums);
        // throw new Error('test');

        return previousData;
    }

    private calculateEMI(
        rates: number,
        NumberOfPremiums: number,
        Amount: number,
        ReducingOrFlatRate: string,
        accountType: string,
    ): number {
        let emi: number;
        if (ReducingOrFlatRate === REDUCING_RATE) {
            // For reducing rate of interest
            const interest = rates / 1200;
            emi =
                (interest *
                    -Amount *
                    Math.pow(1 + interest, NumberOfPremiums)) /
                (1 - Math.pow(1 + interest, NumberOfPremiums));
        } else {
            // For flat rate of interest
            let premiumsToCountForInterestInEmp = NumberOfPremiums + 1;
            console.log('no Sl Account', premiumsToCountForInterestInEmp);
            console.log('ReducingOrFlatRate', ReducingOrFlatRate);
            if (accountType === 'Loan Against Deposit') {
                premiumsToCountForInterestInEmp = NumberOfPremiums;
                console.log('Sl Account', premiumsToCountForInterestInEmp);
            }
            emi =
                ((Amount * rates * premiumsToCountForInterestInEmp) / 1200 +
                    Amount) /
                NumberOfPremiums;
            console.log('EMI Created', emi);
        }
        return Math.round(emi);
    }
}
