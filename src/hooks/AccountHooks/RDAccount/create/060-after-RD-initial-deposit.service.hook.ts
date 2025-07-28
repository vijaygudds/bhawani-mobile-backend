import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { SPACE, TRA_RECURRING_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { RDAccountCreateDataDTO } from './RD-account-create.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';
import { Member } from 'src/models/Member';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class DepositInitialAmountInRDAccountOnCreate extends BaseHook {
    priority = 6;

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
            RDAccount,
            RDAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<RDAccount, RDAccountCreateDataDTO>> {
        await this._validateData(previousData.data, RDAccountCreateDataDTO);

        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        const member = await this.memberModel.findOne({
            where: { id: previousData.modelInstance.member_id },
            transaction,
        });
        const narration =
            'Recurring Amount Deposit In ' +
            SPACE +
            previousData.modelInstance.AccountNumber +
            SPACE +
            '( ' +
            member.name +
            ' )';
        const deposit_record = {
            id: previousData.modelInstance.id,
            Amount: previousData.data.initial_opening_amount,
            debit_account: {
                id: previousData.data.debit_account_id,
                AccountNumber: debitAccount.AccountNumber,
            },
            narration: narration,
            deactivatedSavingAccount:
                previousData.data.deactivatedSavingAccount,
            transaction_reference: previousData.data.transaction_reference,
            transaction_reference_type:
                previousData.data.transaction_reference_type,
        };

        await this.qnatkControllerService.executeActionWithFile<UserDTO>(
            'RDAccount',
            'deposit',
            deposit_record,
            previousData.user,
            previousData.files,
            false,
            transaction,
        );
        // throw new Error('fklfjlfjdlg');
        return previousData;
    }
}
