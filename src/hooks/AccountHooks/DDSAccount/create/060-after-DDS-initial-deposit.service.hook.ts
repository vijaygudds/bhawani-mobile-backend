import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { DDSAccountCreateDataDTO } from './DDS-account-create.dto';
import { SPACE, TRA_DDS_ACCOUNT_AMOUNT_DEPOSIT } from 'src/dto/constants';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { AccountService } from '../../../../account/account.service';
import { UserDTO } from '../../../../dto/user-token.dto';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';
import { Member } from 'src/models/Member';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class DepositInitialAmountInDDSAccountOnCreate extends BaseHook {
    priority = 5;

    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Member) private memberModel: typeof Member,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            DDSAccount,
            DDSAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<DDSAccount, DDSAccountCreateDataDTO>> {
        await this._validateData(previousData.data, DDSAccountCreateDataDTO);

        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        // console.log('previous data File', previousData.files);
        // throw new Error('Invalid');
        // const receipt_image = previousData.files[1];
        const member = await this.memberModel.findOne({
            where: { id: previousData.modelInstance.member_id },
            transaction,
        });
        const narration =
            'DDS Amount Deposit In ' +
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
        console.log('TRA_DDS_ACCOUNT_AMOUNT_DEPOSIT===>>>');
        await this.qnatkControllerService.executeActionWithFile<UserDTO>(
            'DDSAccount',
            'deposit',
            deposit_record,
            previousData.user,
            previousData.files,
            false,
            transaction,
        );

        return previousData;
    }
}
