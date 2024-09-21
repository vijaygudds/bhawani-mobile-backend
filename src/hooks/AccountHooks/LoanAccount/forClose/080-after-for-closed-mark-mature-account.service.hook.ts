import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { AccountForCloseDataDTO } from '../../account-forclose.dto';

@Injectable()
export class AfterForClosedCheckAndUpdateAccountStatus extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            LoanAccount,
            AccountForCloseDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountForCloseDataDTO, UserDTO>
    > {
        // console.log(
        //     'previousData.modelInstance.CurrentBalanceCr ',
        //     previousData.modelInstance.CurrentBalanceCr,
        // );
        // console.log(
        //     'previousData.modelInstance.CurrentBalanceDr ',
        //     previousData.modelInstance.CurrentBalanceDr,
        // );
        // console.log(
        //     'Diff  ',
        //     previousData.modelInstance.CurrentBalanceDr -
        //         previousData.modelInstance.CurrentBalanceCr,
        // );

        const drBalance = previousData.modelInstance.CurrentBalanceDr;
        const crBalance = previousData.modelInstance.CurrentBalanceCr;
        const balance = drBalance - crBalance;
        console.log('drBalance  ', drBalance);
        console.log('crBalance  ', crBalance);
        console.log('balance  ', balance);

        if (balance === 0) {
            console.log(' in if balance');
            previousData.modelInstance.ActiveStatus = false;
            previousData.modelInstance.MaturedStatus = true;
            previousData.modelInstance.inactive_date =
                previousData.user.workingDate.getDate();
            await previousData.modelInstance.save({ transaction });
        }

        return previousData;
    }
}
