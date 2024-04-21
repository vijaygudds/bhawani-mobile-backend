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
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { AccountConveyanceDataDTO } from './account-conveyance.dto';

@Injectable()
export class CreateConveyanceTransactionOnSavingAccount extends BaseHook {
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
            SavingAccount,
            AccountConveyanceDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            SavingAccount,
            AccountConveyanceDataDTO,
            UserDTO
        >
    > {
        console.log('previousData.data=> Conveyance =>', previousData.data);
        await this.accountService.conveyance(
            previousData.data.staff.name,
            previousData.data.Amount,
            previousData.data.narration,
            previousData.modelInstance,
            previousData.user,
            transaction,
        );
        return previousData;
    }
}
