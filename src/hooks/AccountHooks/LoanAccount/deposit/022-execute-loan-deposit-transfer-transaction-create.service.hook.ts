import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import {
    SPACE,
    TRA_DEPOSIT_TRANSFER,
    TRA_LOAN_ACCOUNT_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';

@Injectable()
export class ValidateLoanAccountDataAndCreateDepositTransaction extends BaseHook {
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
            LoanAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, AccountDepositDataDTO, UserDTO>
    > {
        console.log('file 2');
        if (
            !previousData.data.gstEntry &&
            previousData.data.Amount &&
            !previousData.data.memoPenalty &&
            previousData.data.TransferMode
        ) {
            console.log('file 2 In');
            // console.log('previousData-deposit => ', previousData.data);
            // console.log('previousData-user => ', previousData.user);
            // console.log(
            //     'previousData.modelInstance',
            //     previousData.modelInstance,
            // );
            // throw new Error('no this is  deposit Transfer page');
            // throw new Error('Emi Deposited file 2');
            if (!previousData.user.branch_id) {
                previousData.user.branch_id =
                    previousData.data.debit_account.branch_id;
            }
            // console.log(
            //     'previousModelInstance-deposit => ',
            //     previousData.modelInstance,
            // );
            // throw new Error('gesgt');
            const narration = previousData.data.narration
                ? previousData.data.narration
                : TRA_DEPOSIT_TRANSFER +
                  SPACE +
                  previousData.modelInstance.AccountNumber;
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
            console.log('EMI UUID', previousData.data.transaction_uuid);
            previousData.data.transaction_id = await trans.execute();
        }
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
