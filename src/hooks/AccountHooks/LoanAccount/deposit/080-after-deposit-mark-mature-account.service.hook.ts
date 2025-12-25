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

@Injectable()
export class AfterDepositCheckAndUpdateAccountStatus extends BaseHook {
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
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountDepositDataDTO, UserDTO>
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
        // console.log('markMature', previousData);
        // throw new Error('Mark Mature Page');
        const drBalance = previousData.modelInstance.CurrentBalanceDr;
        const crBalance = previousData.modelInstance.CurrentBalanceCr;
        const balance = drBalance - crBalance;
        console.log('drBalance  ', drBalance);
        console.log('crBalance  ', crBalance);
        console.log('balance  ', balance);

        if (balance === 0) {
            console.log(' in if balance');
            previousData.modelInstance.ActiveStatus = false;
            previousData.modelInstance.inactive_date =
                previousData.user.workingDate.getDate();
            previousData.modelInstance.MaturedStatus = true;
            await previousData.modelInstance.save({ transaction });
        }

        // throw new Error('loan account update not implemented');

        return previousData;
    }
}
