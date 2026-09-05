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
import { SPACE, TRA_PENALTY_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';

@Injectable()
export class CreateTransferPenaltyTransactionOnLoanAccount extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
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
        await this._validateData(previousData.data, AccountDepositDataDTO);
        console.log('previousData.data.gstEntry', previousData.data.gstEntry);
        console.log('previousData.data.penalty', previousData.data.penalty);
        if (
            !previousData.data.gstEntry &&
            previousData.data.penalty &&
            !previousData.data.memoPenalty &&
            previousData.data.TransferMode
        ) {
            console.log(
                'IN previousData.data.penalty',
                previousData.data.penalty,
            );
            // throw new Error('IN');
            // throw new Error('no this is normal penalty deposit');
            // if (!previousData.data.penalty) return previousData;
            let narration = previousData.data.narration;
            if (narration) {
                narration = previousData.data.narration;
            } else {
                narration =
                    'Penal Interest Received in Account' +
                    SPACE +
                    previousData.modelInstance.AccountNumber;
            }
            // console.log('penalty => previousData => ', narration);
            // throw new Error('penalty => ');
            const penalty = await this.accountService.penalty(
                previousData.data.penalty,
                narration,
                previousData.modelInstance,
                previousData.data.debit_account.AccountNumber,
                previousData.user,
                transaction,
                previousData.data.transaction_reference_type,
                previousData.data.transaction_reference,
                previousData.data.transaction_uuid,
            );
            await previousData.modelInstance.reload({ transaction });
            const trn = await this.transactionModel.findOne({
                where: { id: penalty },
                transaction,
            });
            // console.log('penalty uuid', previousData.data.transaction_uuid);
            // console.log('previousData.data.Amount', previousData.data.Amount);
            // throw new Error('Penalty');
            if (!previousData.data.Amount) {
                previousData.data.transaction_id = trn.id;
                previousData.data.transaction_uuid = trn.uuid;
            }
            console.log('penalty page model', previousData);
        }
        // throw new Error('Out');
        return previousData;
    }
}
