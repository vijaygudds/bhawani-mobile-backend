import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { CurrentAccountCreateDataDTO } from './current-account-create.dto';
import CurrentAccount from 'src/models/Accounts/Current/CurrentAccount';
import {
    CASH_ACCOUNT,
    SPACE,
    TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';

@Injectable()
export class DepositInitialAmountInCurrentAccountOnCreate extends BaseHook {
    priority = 2;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            CurrentAccount,
            CurrentAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterHookParamsWithFiles<CurrentAccount, CurrentAccountCreateDataDTO>
    > {
        await this._validateData(
            previousData.data,
            CurrentAccountCreateDataDTO,
        );

        // const debitAccount = await this.accountService.getAccountById(
        //     previousData.data.debit_account_id,
        //     transaction,
        // );
        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;
        console.log('branhc Code = > ', branchCode);
        const debitAccount =
            await this.accountService.getAccountByAccountNumber(
                branchCode + SPACE + CASH_ACCOUNT,
                transaction,
            );
        console.log('debit Account Current = > ', debitAccount);
        const deposit_record = {
            id: previousData.modelInstance.id,
            Amount: previousData.data.Amount,
            debit_account: {
                id: debitAccount.id,
                AccountNumber: debitAccount.AccountNumber,
            },
            narration: TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT,
            transaction_reference_type:
                previousData.data.transaction_reference_type,
            transaction_reference: previousData.data.transaction_reference,
        };

        await this.qnatkControllerService.executeAction<UserDTO>(
            'CurrentAccount',
            'deposit',
            deposit_record,
            previousData.user,
            false,
            transaction,
        );
        return previousData;
    }
}
