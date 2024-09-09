import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { CASH_ACCOUNT, SPACE, TRA_BANK_DEPOSIT } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultAccountDepositDataDTO } from './default-account-deposit.dto';

@Injectable()
export class ValidateDefaultAccountDataAndCreateDepositTransaction extends BaseHook {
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
            DefaultAccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountDepositDataDTO,
            UserDTO
        >
    > {
        // console.log('previousData.data.gstEntry  ===  ', previousData.data);
        if (typeof previousData.data.debit_account === 'string') {
            previousData.data.debit_account = JSON.parse(
                previousData.data.debit_account,
            );
        }
        previousData.data = await this._validateData(
            previousData.data,
            DefaultAccountDepositDataDTO,
        );
        console.log('previousData-bank-deposit => ', previousData.data);
        if (!previousData.data.gstEntry && previousData.data.staff) {
            // console.log(
            //     'previousModelInstance-deposit => ',
            //     previousData.modelInstance,
            // );
            let narration =
                previousData.data.narration +
                SPACE +
                previousData.data.staff.name;
            if (!narration)
                narration =
                    'Being cash deposited in ' +
                    SPACE +
                    previousData.modelInstance.AccountNumber +
                    SPACE +
                    'By' +
                    SPACE +
                    previousData.data.staff.name;
            console.log('default deposit bank-deposit => ', narration);
            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_BANK_DEPOSIT,
                ),
                previousData.user.branch_id,
                narration,
                previousData.user.workingDate.toString(false),
                previousData.user.id,
                false,
                transaction,
                previousData.modelInstance.id,
                previousData.data.transaction_reference_type,
                previousData.data.transaction_reference,
            );
            const branchCode =
                previousData.user.branch.Code; /* .$get('branch')) */
            // .Code;
            const creditAccount =
                await this.accountService.getAccountByAccountNumber(
                    branchCode + SPACE + CASH_ACCOUNT,
                    transaction,
                );
            await trans.addDebitAccount(
                previousData.modelInstance.AccountNumber,
                previousData.data.Amount,
            );
            await trans.addCreditAccount(
                creditAccount.AccountNumber,
                previousData.data.Amount,
            );
            previousData.data.transaction_uuid = trans.uuid;
            previousData.data.transaction_id = await trans.execute();
        }
        // throw new Error('file 010');
        return previousData;
    }
}
