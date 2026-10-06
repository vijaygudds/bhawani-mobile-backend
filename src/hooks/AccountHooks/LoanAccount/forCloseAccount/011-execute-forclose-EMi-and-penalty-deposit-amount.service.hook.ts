import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    ActionExecuteWithFilesParams,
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
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';

@Injectable()
export class ExecuteForCloseTransactionForEMIAndPenalty extends BaseHook {
    priority = 0;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteWithFilesParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<ActionExecuteWithFilesParams<LoanAccount>> {
        const amount = Number(previousData.data.Amount ?? 0);
        const penalty = Number(previousData.data.penalty ?? 0);

        console.log('previous data Amount', amount);
        console.log('previous data penalty', penalty);

        if (amount > 0 || penalty > 0) {
            await this.bhawaniQnatkControllerService.executeActionWithFile<UserDTO>(
                'LoanAccount',
                'deposit',
                previousData.data,
                previousData.user,
                previousData.files,
                false,
                transaction,
            );
        }
        console.log('Forclose penalty uuid', previousData.data.uuid);

        // throw new Error('ForClosed');
        return previousData;
    }
}
