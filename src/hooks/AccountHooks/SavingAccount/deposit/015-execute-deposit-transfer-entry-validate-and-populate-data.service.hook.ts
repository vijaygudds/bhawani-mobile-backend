import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';

import {
    SPACE,
    TRA_DEPOSIT_TRANSFER,
    TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';

@Injectable()
export class ValidateSavingAccountDataAndCreateDepositTransferTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            SavingAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<SavingAccount, AccountDepositDataDTO, UserDTO>
    > {
        if (previousData.data.TransferMode > 0) {
            // console.log('previousData-deposit => ', previousData.data);
            // console.log(
            //     'previousData.data.TransferMode => ',
            //     previousData.data.TransferMode,
            // );
            // throw new Error('yes Transfer Mode');

            // throw new Error('not working in deposit transfer');
            // await this._validateData(previousData.data, AccountDepositDataDTO);
            let narration = previousData.data.narration;
            if (!narration)
                narration =
                    'Saving Account Amount Deposit In ' +
                    SPACE +
                    previousData.modelInstance.AccountNumber;
            // const narration = previousData.data.narration
            //     ? previousData.data.narration
            //     : TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT;
            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_DEPOSIT_TRANSFER,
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
            // const debitAccount =
            //     await this.accountService.getAccountByAccountNumber(
            //         previousData.user.branch.Code + CASH_ACCOUNT,
            //         transaction,
            //     );
            await trans.addDebitAccount(
                previousData.data.debit_account.AccountNumber,
                previousData.data.Amount,
            );
            await trans.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                previousData.data.Amount,
            );
            previousData.data.transaction_uuid = trans.uuid;
            previousData.data.transaction_id = await trans.execute();
            await previousData.modelInstance.reload({ transaction });
        }
        return previousData;
    }
}
