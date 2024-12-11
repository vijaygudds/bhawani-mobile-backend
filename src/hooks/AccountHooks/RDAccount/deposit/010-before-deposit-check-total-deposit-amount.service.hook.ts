import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TRA_INTEREST_POSTING_IN_RECURRING } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { HelperService } from '../../../../helper/helper.service';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class CheckTotalDepositAmountForRD extends BaseHook {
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
            RDAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<RDAccount, AccountDepositDataDTO, UserDTO>
    > {
        const asOnDate = previousData.user.workingDate;

        const totalCrBalance: number =
            await this.accountService.getAccountBalanceAsOfDate(
                previousData.modelInstance,
                asOnDate.toString(),
                'Cr',
                transaction,
            );

        const total_interest_paid: number =
            await this.accountService.getTransactionSumBetweenDates(
                previousData.modelInstance,
                '1970-01-01',
                asOnDate.addDays(1).toString(),
                'Cr',
                [
                    await this.transactionService.getTransactionTypeId(
                        TRA_INTEREST_POSTING_IN_RECURRING,
                    ),
                ],
                transaction,
            );

        // const totalDepositAmount = Number(
        //     previousData.modelInstance.CurrentBalanceCr +
        //         previousData.data.Amount -
        //         total_interest_paid,
        // );
        const totalDepositAmount =
            Math.round(
                (previousData.modelInstance.CurrentBalanceCr +
                    previousData.data.Amount -
                    total_interest_paid) *
                    100,
            ) / 100;
        // const totalDepositAmount =
        //     totalCrBalance + previousData.data.Amount - total_interest_paid;
        // const totalDepositAmount = totalCrBalance + previousData.data.Amount;

        const NumberOfPremiums = previousData.modelInstance.scheme_json[
            'NumberOfPremiums'
        ] as number;

        // const totalAllowedAmount =
        //     NumberOfPremiums * previousData.modelInstance.Amount +
        //     total_interest_paid;
        const totalAllowedAmount =
            NumberOfPremiums * previousData.modelInstance.Amount;
        console.log(
            'previousData.modelInstance.CurrentBalanceCr',
            previousData.modelInstance.CurrentBalanceCr,
        );
        console.log('totalCrBalance', totalCrBalance);
        console.log('previousData.data.Amount', previousData.data.Amount);
        console.log('NumberOfPremiums', NumberOfPremiums);
        console.log('total_interest_paid', total_interest_paid);
        console.log('totalDepositAmount', totalDepositAmount);
        console.log('totalAllowedAmount', totalAllowedAmount);
        // throw new Error('test');
        if (totalDepositAmount > totalAllowedAmount) {
            throw new ValidationException({
                deposit_in_account: [
                    "Can't deposit more than allowed amount or " +
                        (await this.accountService.getDuePremiums(
                            previousData.modelInstance,
                            previousData.user.workingDate.toString(),
                        )) +
                        ' premiums',
                ],
            });
            // throw new Error(
            //     "Can't deposit more than allowed amount or " +
            //         (await this.accountService.getDuePremiums(
            //             previousData.modelInstance,
            //             previousData.user.workingDate.toString(),
            //         )) +
            //         ' premiums',
            // );
        }
        // throw new Error('vxlkvjlkjsd');
        return previousData;
    }
}
