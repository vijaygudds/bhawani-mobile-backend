import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TRA_INTEREST_POSTING_IN_DDS } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { HelperService } from '../../../../helper/helper.service';

@Injectable()
export class CheckTotalDepositAmountForDDS extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            DDSAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<DDSAccount, AccountDepositDataDTO, UserDTO>
    > {
        const asOnDate = previousData.user.workingDate;
        console.log('In deposit first hooks');
        const totalCrBalance: number =
            await this.accountService.getAccountBalanceAsOfDate(
                previousData.modelInstance,
                asOnDate.toString(),
                'Cr',
                transaction,
            );
        console.log('In deposit first hooks total_CR Balance', totalCrBalance);

        const total_interest_paid: number =
            await this.accountService.getTransactionSumBetweenDates(
                previousData.modelInstance,
                '1970-01-01',
                asOnDate.addDays(1).toString(),
                'Cr',
                [
                    await this.transactionService.getTransactionTypeId(
                        TRA_INTEREST_POSTING_IN_DDS,
                    ),
                ],
                transaction,
            );
        console.log(
            'In deposit first hooks total Interest Paid ===> ',
            total_interest_paid,
        );
        console.log(
            'previousData.modelInstance.CurrentBalanceCr ===> ',
            previousData.modelInstance.CurrentBalanceCr,
        );
        console.log(
            'previousData.data.Amount ===> ',
            typeof previousData.data.Amount,
        );

        // const totalDepositAmount =
        //     totalCrBalance + previousData.data.Amount - total_interest_paid;
        // const totalDepositAmount =
        //     previousData.modelInstance.CurrentBalanceCr +
        //     previousData.data.Amount -
        //     total_interest_paid;
        if (typeof previousData.data.Amount === 'string') {
            previousData.data.Amount = parseFloat(previousData.data.Amount);
        }
        const totalDepositAmount =
            previousData.modelInstance.CurrentBalanceCr +
            previousData.data.Amount -
            total_interest_paid;

        console.log(
            'In deposit first hooks totalDepositAmount===>   ',
            totalDepositAmount,
        );

        const NumberOfPremiums = previousData.modelInstance.scheme_json[
            'NumberOfPremiums'
        ] as number;
        console.log(
            'In deposit first hooks NumberOfPremiums=== ',
            NumberOfPremiums,
        );

        // const totalAllowedAmount =
        //     NumberOfPremiums * previousData.modelInstance.Amount +
        //     total_interest_paid;
        const totalAllowedAmount =
            NumberOfPremiums * previousData.modelInstance.Amount;
        console.log(
            'In deposit first hooks totalAllowedAmount===> ',
            totalAllowedAmount,
        );

        if (totalDepositAmount > totalAllowedAmount) {
            console.log(
                'In deposit first hooks totalDepositAmount > totalAllowedAmount===> ',
                totalAllowedAmount,
            );
            throw new Error(
                "Can't deposit more than allowed amount or " +
                    (await this.accountService.getDuePremiums(
                        previousData.modelInstance,
                        previousData.user.workingDate.toString(),
                    )) +
                    ' premiums',
            );
        }

        return previousData;
    }
}
