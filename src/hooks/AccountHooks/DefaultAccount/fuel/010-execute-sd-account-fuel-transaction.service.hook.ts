import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { HelperService } from '../../../../helper/helper.service';
import { DefaultSDAccountFuelDataDTO } from './default-sd-account-fuel.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { SPACE } from 'src/dto/constants';

@Injectable()
export class CreateFuelTransactionOnSDAccount extends BaseHook {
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
            DefaultAccount,
            DefaultSDAccountFuelDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultSDAccountFuelDataDTO,
            UserDTO
        >
    > {
        console.log('previousData.data=> Fuel =>', previousData.data);
        if (previousData.modelInstance.scheme_name !== 'Sundry Debtor') {
            throw new ValidationException({
                debit_account: [
                    'Cannot Process this Transaction  Credit account is not SD Or Saving',
                ],
            });
        }
        console.log('Check Active Loan & Deposit Account on this Member  Ok ');
        await this.accountService.fuel(
            previousData.data.staff.name,
            previousData.data.Amount,
            previousData.data.narration,
            previousData.modelInstance,
            previousData.user,
            previousData.data.type,
            previousData.data.vehicleNo.trim(),
            transaction,
        );
        return previousData;
    }
}
