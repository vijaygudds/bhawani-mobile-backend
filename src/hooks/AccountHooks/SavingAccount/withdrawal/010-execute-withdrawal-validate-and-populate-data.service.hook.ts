import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';

import { SPACE, TRA_SAVING_ACCOUNT_AMOUNT_WITHDRAWAL } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountWithdrawlDataDTO } from '../../account-withdrawl.dto';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ValidateSavingAccountDataAndCreateWithdrawalTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            SavingAccount,
            AccountWithdrawlDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            SavingAccount,
            AccountWithdrawlDataDTO,
            UserDTO
        >
    > {
        console.log('previousData-Withdrawal => ', previousData.data);
        await this._validateData(previousData.data, AccountWithdrawlDataDTO);
        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        let amount = previousData.data.Amount;
        if (
            previousData.data.deactivatedSavingAccount &&
            previousData.data.postInterest
        ) {
            amount =
                Number(previousData.modelInstance.CurrentBalanceCr || 0) +
                Number(previousData.modelInstance.OpeningBalanceCr || 0) -
                Number(previousData.modelInstance.CurrentBalanceDr || 0) +
                Number(previousData.modelInstance.OpeningBalanceDr || 0);
        }

        if (
            previousData.data.credit_account.scheme_name === 'Cash Account' &&
            amount > 30000
        ) {
            throw new ValidationException({
                credit_account: [
                    'Cash Account transactions cannot exceed ₹30,000. Current amount: ₹' +
                        amount +
                        '. Please select a different account for this transfer.',
                ],
            });
        }

        let narration = previousData.data.narration;
        if (!narration)
            narration =
                'Saving Account Amount Withdrawal In ' +
                SPACE +
                previousData.modelInstance.AccountNumber;
        const trans = this.transactionService.createNewTransaction(
            5,
            previousData.user.branch_id,
            narration,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
            previousData.data.transaction_reference_type,
            previousData.data.transaction_reference,
            previousData.data.transaction_uuid,
        );
        // const debitAccount =
        //     await this.accountService.getAccountByAccountNumber(
        //         previousData.user.branch.Code + CASH_ACCOUNT,
        //         transaction,
        //     );
        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            amount,
        );
        await trans.addCreditAccount(
            previousData.data.credit_account.AccountNumber,
            amount,
        );
        if (previousData.data.credit_account.account_type === 'SM') {
            console.log('SMAccount member', previousData.modelInstance);
            const shareInfo = {
                deposit_in_account: {
                    member: { id: previousData.data.credit_account.member.id },
                },
                Amount: previousData.data.Amount,
                status: 'Issued',
                ActiveStatus: true,
            };
            await this.qnatkControllerService.addNew<UserDTO>(
                'Share',
                shareInfo,
                previousData.user,
                transaction,
            );
        }
        console.log('amount===>', amount);
        console.log('postInterest===>', previousData.data.postInterest);
        console.log(
            'deactivatedSavingAccount===>',
            previousData.data.deactivatedSavingAccount,
        );
        // throw new Error('check last Saving Withdrawal');
        await trans.execute();
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
