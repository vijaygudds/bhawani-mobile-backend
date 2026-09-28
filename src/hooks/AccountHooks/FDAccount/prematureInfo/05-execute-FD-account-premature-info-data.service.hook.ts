import { Injectable } from '@nestjs/common';

import {
    ActionExecuteParams,
    AfterHookParams,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { PreMatureAccountDataDTO } from '../../premature-rd-account.dto';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import Scheme from 'src/models/Scheme';
import { InjectModel } from '@nestjs/sequelize';
import { MyDate } from 'src/helper/my-date';
import { TRA_INTEREST_POSTING_IN_RECURRING } from 'src/dto/constants';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ValidatePreMatureInfoFDAccountData extends BaseHook {
    priority = 1;

    constructor(
        private accountService: AccountService,
        @InjectModel(AccountTransactionRow)
        private transactionRowModel: typeof AccountTransactionRow,
        @InjectModel(Scheme)
        private scheme: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<
            RDAccount,
            PreMatureAccountDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<any> {
        const lockStatus = previousData.modelInstance.LockingStatus;
        const lockType = previousData.modelInstance.locking_type;
        // Member Death
        // Member Death
        if (lockStatus && lockType === 'Member Death') {
            throw new ValidationException({
                pre_mature_account: [
                    'This Account is Locked Because Member is Death',
                ],
            });
        }
        const pre_info = await this.preMatureInfo(
            previousData.modelInstance,
            previousData,
            false,
            transaction,
        );
        console.log('preMature  ===', pre_info);

        return {
            success: true,
            prematureDetails: pre_info,
            message: 'Premature info retrieved successfully',
        };
    }

    // public async preMatureInfo(
    //     account: FDAccount,
    //     previousData,
    //     isMaturity = false,
    //     transaction: Transaction,
    // ): Promise<any> {
    //     // Parse pre-mature interest slabs
    //     // Format: "365:9.50,547:10.0,730:10.25,1095:10.25"
    //     const percentagesString = account.scheme_json
    //         .pre_mature_interests as string;
    //     const slabs = percentagesString
    //         .split(',')
    //         .map((pair) => {
    //             const [days, percentage] = pair.split(':').map(parseFloat);
    //             return { days, percentage };
    //         })
    //         .sort((a, b) => a.days - b.days); // Sort by days ascending

    //     const created_myDate = new MyDate(account.created_at.toString());
    //     const maturity_myDate = new MyDate(account.maturity_date.toString());
    //     const working_myDate = previousData.user.workingDate;

    //     // Calculate total days from account creation to working date
    //     const daysTotal = working_myDate.daysDifference(
    //         created_myDate.getDate(),
    //     );

    //     const info = {
    //         monthsTotal: Math.floor(daysTotal / 30), // For reference
    //         daysMonthsTotal: daysTotal, // Total days completed
    //         applicablePercentage: 0,
    //         canPremature: false,
    //         applicableDays: 0,
    //         isMatured: false,
    //     };

    //     console.log('FD info - Days completed:', daysTotal);

    //     // Check if isMaturity flag is true (manual maturity processing)
    //     if (isMaturity) {
    //         // Manual maturity - full scheme interest rate applies
    //         info.applicablePercentage = account.scheme_json.interest as number;
    //         info.isMatured = true;
    //         info.canPremature = false;
    //         info.applicableDays = maturity_myDate.daysDifference(
    //             created_myDate.getDate(),
    //         );
    //         console.log('Manual Maturity - Full scheme interest applies');
    //         return info;
    //     }

    //     // Account is being closed prematurely
    //     // Find applicable slab based on days completed
    //     let applicableSlab = null;

    //     for (let i = 0; i < slabs.length; i++) {
    //         if (daysTotal >= slabs[i].days) {
    //             applicableSlab = slabs[i];
    //         } else {
    //             break;
    //         }
    //     }

    //     if (applicableSlab) {
    //         // For all premature cases: apply 3% penalty on slab rate
    //         const penaltyPercentage = 3;
    //         info.applicablePercentage = Math.max(
    //             0,
    //             applicableSlab.percentage - penaltyPercentage,
    //         );
    //         info.applicableDays = applicableSlab.days;
    //         info.canPremature = true;

    //         console.log(
    //             `Premature closure - Slab: ${applicableSlab.days} days @ ${applicableSlab.percentage}%, ` +
    //                 `After penalty: ${info.applicablePercentage}%`,
    //         );
    //     } else {
    //         // No slab completed yet
    //         info.applicablePercentage = 0;
    //         info.applicableDays = 0;
    //         info.canPremature = false;
    //         console.log('No slab completed - Cannot premature yet');
    //     }

    //     return info;
    // }
    public async preMatureInfo(
        account: FDAccount,
        previousData,
        isMaturity = false,
        transaction: Transaction,
    ): Promise<any> {
        // Parse pre-mature interest slabs
        // Format: "365:9.50,547:10.0,730:10.25,1095:10.25"
        const percentagesString = account.scheme_json
            .pre_mature_interests as string;
        const slabs = percentagesString
            .split(',')
            .map((pair) => {
                const [days, percentage] = pair.split(':').map(parseFloat);
                return { days, percentage };
            })
            .sort((a, b) => a.days - b.days); // Sort by days ascending

        const created_myDate = new MyDate(account.created_at.toString());
        const working_myDate = previousData.user.workingDate;

        // Calculate total days from account creation to working date (CURRENT DATE)
        const daysTotal = working_myDate.daysDifference(
            created_myDate.getDate(),
        );

        const info = {
            monthsTotal: Math.floor(daysTotal / 30), // For reference
            daysMonthsTotal: daysTotal, // Total days completed
            applicablePercentage: 0,
            canPremature: false,
            applicableDays: daysTotal, // FIXED: Always based on current date - created_at
            isMatured: false,
            prematureInterest: 0,
            prematureAmount: account.Amount || 0,
            principleAmount: 0,
        };

        console.log('account.Amount:', account.Amount);
        console.log('account.Current balance cr:', account.CurrentBalanceCr);
        console.log('FD info - Days completed:', daysTotal);

        // Determine interest rate based on maturity or premature
        let interestRate = 0;

        // Check if isMaturity flag is true (manual maturity processing)
        if (isMaturity) {
            // Manual maturity - full scheme interest rate applies
            interestRate = account.scheme_json.interest as number;
            info.applicablePercentage = interestRate;
            info.isMatured = true;
            info.canPremature = false;
            // FIXED: applicableDays remains daysTotal (current date - created_at)
            console.log('Manual Maturity - Full scheme interest applies');
        } else {
            // Account is being closed prematurely
            // Find applicable slab based on days completed
            let applicableSlab = null;

            for (let i = 0; i < slabs.length; i++) {
                if (daysTotal >= slabs[i].days) {
                    applicableSlab = slabs[i];
                    console.log('applicableSlab', applicableSlab);
                } else {
                    break;
                }
            }

            if (applicableSlab) {
                // For all premature cases: apply 3% penalty on slab rate
                const penaltyPercentage = 3;
                interestRate = Math.max(
                    0,
                    applicableSlab.percentage - penaltyPercentage,
                );
                info.applicablePercentage = interestRate;
                // FIXED: applicableDays already set to daysTotal above
                info.canPremature = true;

                console.log(
                    `Premature closure - Slab: ${applicableSlab.days} days @ ${applicableSlab.percentage}%, ` +
                        `After penalty: ${info.applicablePercentage}%`,
                );
            } else {
                // No slab completed yet
                info.applicablePercentage = 0;
                info.applicableDays = 0; // No days applicable if can't premature
                info.canPremature = false;
                console.log('No slab completed - Cannot premature yet');
                return info;
            }
        }

        const transactions = await this.transactionRowModel.findAll({
            where: {
                account_id: previousData.modelInstance.id,
            },
            transaction,
        });
        const crSumRaw = transactions.reduce(
            (sum, row) => sum + Number(row.amountCr),
            0,
        );
        const crSum = Math.round(crSumRaw * 1000) / 1000;
        // Calculate maturity amount with compound interest (yearly compounding)
        const maturityAmount = this.calculateCompoundInterest(
            info.prematureAmount,
            interestRate,
            daysTotal, // Using actual days completed
            true,
        );

        info.prematureInterest =
            Math.round((maturityAmount - crSum) * 100) / 100;
        console.log('maturityAmount', maturityAmount);
        console.log('crSum', crSum);
        console.log('info.prematureInterest', info.prematureInterest);
        // Calculate premature amount after deducting premature interest
        if (info.prematureInterest > 0) {
            info.prematureAmount =
                Math.round(
                    (maturityAmount - Math.abs(info.prematureInterest)) * 100,
                ) / 100;
        } else {
            info.prematureAmount =
                Math.round((crSum - Math.abs(info.prematureInterest)) * 100) /
                100;
        }
        console.log(
            `Final Calculation - Principal: ${info.prematureAmount}, ` +
                `Rate: ${interestRate}%, Days: ${daysTotal}, ` +
                `Maturity Amount: ${info.prematureInterest}`,
        );

        return info;
    }

    /**
     * Calculate compound interest (yearly compounding with remaining days)
     * Based on PHP logic: compounds yearly, then calculates remaining days
     */
    private calculateCompoundInterest(
        prematureAmount: number,
        interestRate: number,
        totalDays: number,
        calculateRemainingDays: boolean = true,
    ): number {
        let onAmount = prematureAmount;

        // Calculate complete years and remaining days
        const yearsCompleted = Math.floor(totalDays / 365);
        const remainingDays = totalDays % 365;

        console.log(
            `Compound Interest - Years: ${yearsCompleted}, Remaining Days: ${remainingDays}`,
        );

        // Compound interest for complete years
        for (let i = 0; i < yearsCompleted; i++) {
            const interest = (onAmount * interestRate) / 100;
            onAmount += interest;
            console.log(`Year ${i + 1}: Amount = ${onAmount}`);
            console.log(`loop Interest - ${interest}`);
        }

        // Calculate interest for remaining days (simple interest)
        if (remainingDays && calculateRemainingDays) {
            const interest = (onAmount * interestRate * remainingDays) / 36500;
            console.log(`calculateRemainingDays onAmount - ${onAmount}`);
            console.log(`calculateRemainingDays Interest - ${interest}`);
            onAmount += interest;
            console.log(
                `Remaining ${remainingDays} days: Final Amount = ${onAmount}`,
            );
        }

        return Math.round(onAmount * 100) / 100; // Round to 2 decimal places
    }
}
