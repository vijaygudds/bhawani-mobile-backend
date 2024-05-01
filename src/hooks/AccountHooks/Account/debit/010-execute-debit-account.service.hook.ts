import { Injectable } from '@nestjs/common';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { AccountService } from '../../../../account/account.service';
import { ActionExecuteParams } from '../../../../qnatk/src';
import Account from '../../../../models/Account';
import { DebitCreditWithTransactionDto } from '../debitcredit-dto';
import { UserDTO } from '../../../../dto/user-token.dto';

@Injectable()
export class DebitAccountExecuteHook extends BaseHook {
    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<
            Account,
            DebitCreditWithTransactionDto,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<any> {
        console.log('debit account previous data', previousData);
        await this.accountService.debitWithTransaction(
            previousData.data.account,
            previousData.data.transactionId,
            previousData.data.onlyTransaction,
            previousData.data.transactionTypeId,
            previousData.data.staff_id,
            previousData.data.branch_id,
            previousData.data.reference_id,
            previousData.data.voucher_no as unknown as string,
            previousData.data.narration,
            previousData.data.transactionDate,
            previousData.data.transaction_reference_type,
            previousData.data.transaction_reference,
            transaction,
            previousData.data.uuid,
        );
        return previousData;
    }
}
