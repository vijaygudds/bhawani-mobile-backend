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
        console.log('applicableDateDay =>', applicableDateDay);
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
                for (const dealerDate of dealerDates) {
                    if (dealerDate >= new Date().getDate()) {
                        applicableDateDay = dealerDate;
                        break; // Break as soon as the first applicable day is found
                    }
                }
            }
        }
        if (!applicableDateDay) {
            applicableDateDay = new Date().getDate();
        }

        // set emi start dateSystem to applicableDateDay for nest month as start dateSystem
        const today = this.helperService.dateSystem();
        let emiStartDate = this.helperService.dateSystem(
            new Date(
                today.getFullYear(),
                today.getMonth() + 1,
                applicableDateDay,
            ),
        );
        // Get premium mode and other required details
        const premiumMode = previousData.modelInstance.scheme_json
            .PremiumMode as string;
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
        // throw new Error('loan sl case check ');
        console.log('emiStartDate =>', emiStartDate);
        console.log('DUEDATE =>', emiStartDate.toString());
        // Create premiums based on the premium mode
        for (let i = 0; i < NumberOfPremiums; i++) {
            if (i > 0) {
                emiStartDate = this.helperService.addPremiumModeInterval(
                    emiStartDate,
                    premiumMode,
                    applicableDateDay,
                );
            }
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
