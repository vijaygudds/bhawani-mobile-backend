import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { SPACE, TRA_SM_ACCOUNT_DEPOSIT_ENTRY } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import SMAccount from 'src/models/Accounts/SM/SMAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from 'src/models/Member';

@Injectable()
export class ValidateSavingAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Member)
        private memberModel: typeof Member,
        @InjectModel(SMAccount)
        private accountModel: typeof SMAccount,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            SMAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<SMAccount, AccountDepositDataDTO, UserDTO>
    > {
        console.log('previousData-deposit 10 => ', previousData.data);
        // // await this._validateData(previousData.data, AccountDepositDataDTO);
        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        const member = await this.memberModel.findOne({
            where: { id: previousData.modelInstance.member_id },
            transaction,
        });
        let narration = previousData.data.narration;
        if (!narration) {
            narration =
                'Default SM Deposit Entry In ' +
                SPACE +
                previousData.modelInstance.AccountNumber;
        }
        narration =
            narration +
            SPACE +
            member?.name +
            `[ ${member.FatherOrHusbandName} ]`;
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                previousData.data.transaction_type
                    ? previousData.data.transaction_type
                    : TRA_SM_ACCOUNT_DEPOSIT_ENTRY,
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
        return previousData;
    }
}
