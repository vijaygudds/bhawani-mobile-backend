import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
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
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<ActionExecuteParams<LoanAccount>> {
        console.log('previous data AMount', previousData.data.Amount);
        console.log('previous data penalty', previousData.data.penalty);

        /* Execute Main Loan Account Deposit  action Hook call for Emi And Penalty Deposit Amount */
        if (previousData.data.Amount) {
            await this.bhawaniQnatkControllerService.executeAction<UserDTO>(
                'LoanAccount',
                'deposit',
                previousData.data,
                previousData.user,
                false,
                transaction,
            );
        }
        console.log('Forclose penalty uuid', previousData.data.uuid);
        // throw new Error('ForClosed');
        return previousData;
    }
}
