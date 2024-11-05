import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { SPACE, TRA_TDS } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { DefaultAccountTDSDataDTO } from './tds-account.dto';

@Injectable()
export class ValidateDefaultAccountDataAndCreateTDSTransaction extends BaseHook {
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
        if (!previousData.data.tds_account) return previousData;
        await this._validateData(previousData.data, DefaultAccountTDSDataDTO);

        // const narration = previousData.data.narration;
        // if (!narration)
        const narration =
            'Being TDS Amount Deducted From' +
            SPACE +
            previousData.data.credit_account.AccountNumber +
            SPACE;
        //TRA_JV_ENTRY type transaction
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(TRA_TDS),
            previousData.user.branch_id,
            narration,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.data.credit_account.id,
            'cash',
            '',
            previousData.data.transaction_uuid,
        );
        await trans.addDebitAccount(
            previousData.data.credit_account.AccountNumber,
            previousData.data.tds,
        );
        await trans.addCreditAccount(
            previousData.data.tds_account.AccountNumber,
            previousData.data.tds,
        );
        previousData.data.transaction_id = await trans.execute();

        return previousData;
    }
}
