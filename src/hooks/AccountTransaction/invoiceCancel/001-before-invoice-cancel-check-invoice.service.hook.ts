import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ReAdjustRelatedAccountBalanceOfTransactionRemove extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before Cancel Invoice Check Invoice is Cancel or not',
            previousData.data,
        );
        if (previousData.data.is_invoice_cancel) {
            throw new ValidationException({
                id: ['Invoice already Cancel'],
            });
        }
        // throw new Error('before');
        return previousData;
    }
}
