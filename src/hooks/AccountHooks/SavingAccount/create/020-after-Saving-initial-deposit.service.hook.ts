import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import { SavingAccountCreateDataDTO } from './saving-account-create.dto';
import {
    CASH_ACCOUNT,
    SPACE,
    TRA_SAVING_ACCOUNT_AMOUNT_DEPOSIT,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';
import { Member } from 'src/models/Member';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class DepositInitialAmountInSavingAccountOnCreate extends BaseHook {
    priority = 2;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Member) private memberModel: typeof Member,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            SavingAccount,
            SavingAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterHookParamsWithFiles<SavingAccount, SavingAccountCreateDataDTO>
    > {
        await this._validateData(previousData.data, SavingAccountCreateDataDTO);

        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        // const branchCode = (await previousData.modelInstance.$get('branch'))
        //     .Code;
        // const debitAccount =
        //     await this.accountService.getAccountByAccountNumber(
        //         branchCode + SPACE + CASH_ACCOUNT,
        //         transaction,
        //     );
        const member = await this.memberModel.findOne({
            where: { id: previousData.modelInstance.member_id },
            transaction,
        });
        // console.log('Account', previousData.modelInstance);
        const narration =
            'Saving Account Amount Deposit In ' +
            SPACE +
            previousData.modelInstance.AccountNumber +
            SPACE +
            '( ' +
            member.name +
            ' )';
        const deposit_record = {
            id: previousData.modelInstance.id,
            Amount: previousData.data.Amount,
            debit_account: {
                id: previousData.data.debit_account_id,
                AccountNumber: debitAccount.AccountNumber,
            },
            narration: narration,
            transaction_reference_type:
                previousData.data.transaction_reference_type,
            transaction_reference: previousData.data.transaction_reference,
        };

        await this.qnatkControllerService.executeAction<UserDTO>(
            'SavingAccount',
            'deposit',
            deposit_record,
            previousData.user,
            false,
            transaction,
        );
        return previousData;
    }
}
