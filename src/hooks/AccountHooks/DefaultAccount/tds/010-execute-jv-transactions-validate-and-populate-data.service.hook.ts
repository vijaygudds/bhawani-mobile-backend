import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { TRA_JV_ENTRY, TRA_TDS } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { DefaultAccountTDSDataDTO } from './tds-account.dto';

@Injectable()
export class ValidateDefaultAccountDataAndCreateJVTransaction extends BaseHook {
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
            DefaultAccount,
            DefaultAccountTDSDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountTDSDataDTO,
            UserDTO
        >
    > {
        console.log('previousData.data.gstEntry  ===  ', previousData.data);

        await this.validateData(previousData.data, DefaultAccountTDSDataDTO);

        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        const narration = previousData.data.narration;
        // if (!narration)
        //     narration =
        //         'Being cash deposited in ' +
        //         SPACE +
        //         previousData.modelInstance.AccountNumber +
        //         SPACE +
        //         'By';
        //TRA_JV_ENTRY type transaction
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(TRA_JV_ENTRY),
            previousData.user.branch_id,
            narration,
            previousData.user.workingDate.toString(),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
        );
        // const debitAccount =
        //     await this.accountService.getAccountByAccountNumber(
        //         previousData.user.branch.Code + CASH_ACCOUNT,
        //         transaction,
        //     );
        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.Amount,
        );
        await trans.addCreditAccount(
            previousData.data.credit_account.AccountNumber,
            previousData.data.Amount,
        );

        console.log(
            'model instance === ',
            previousData.modelInstance.AccountNumber,
        );

        console.log('DR Amount===', previousData.data.Amount);
        console.log('CR Amount===', previousData.data.credit_amount);
        if (previousData.data.Amount != previousData.data.credit_amount) {
            throw new ValidationException({
                Credit: ['CR DR Must be Same'],
            });
        }
        await trans.execute();

        return previousData;
    }
}
