import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import {
    SPACE,
    TRA_DDS_ACCOUNT_AMOUNT_DEPOSIT,
    TRA_DEPOSIT_TRANSFER,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { Member } from 'src/models/Member';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ValidateDDSAccountDataAndCreateDepositTransferTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Member) private memberModel: typeof Member,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DDSAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<DDSAccount, AccountDepositDataDTO, UserDTO>
    > {
        // console.log('previousData-deposit => ', previousData.data);

        // console.log('previousModelInstance-deposit => ', previousData.modelInstance);
        if (previousData.data.TransferMode > 0) {
            // throw new Error('this is Deposit Transfer');
            const member = await this.memberModel.findOne({
                where: { id: previousData.modelInstance.member_id },
                transaction,
            });
            let narration = previousData.data.narration;
            if (!narration)
                narration =
                    'DDS Amount Deposit In ' +
                    SPACE +
                    previousData.modelInstance.AccountNumber +
                    SPACE +
                    '( ' +
                    member.name +
                    ' )';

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
