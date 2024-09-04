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
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountForCloseDataDTO } from '../../account-forclose.dto';

@Injectable()
export class CreateForCloseTransactionOnLoanAccount extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            LoanAccount,
            AccountForCloseDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountForCloseDataDTO, UserDTO>
    > {
        await this.accountService.forCloseTransaction(
            previousData.data.Amount,
            previousData.data.narration,
            previousData.modelInstance,
            previousData.user,
            transaction,
        );
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
