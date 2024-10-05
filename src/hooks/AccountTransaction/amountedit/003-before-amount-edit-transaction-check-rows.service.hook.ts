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
export class BeforeUpdateAmountInTransactionRowsCheckTransactionIsValid extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before transaction Edit  related transaction Rows',
            previousData.data,
        );

        const updateTransactionRows = previousData.data.transactionRows;
        let totalDr = 0;
        let totalCr = 0;
        if (updateTransactionRows && updateTransactionRows.length > 0) {
            for (const relatedRowTrn of updateTransactionRows) {
                totalCr += relatedRowTrn.amountCr;
                totalDr += relatedRowTrn.amountDr;
            }
        }
        console.log(totalDr, totalCr);
        if (totalCr !== totalDr) {
            throw new ValidationException({
                amountCr: [
                    `Cannot Update this Transaction.`,
                    `CR AND DR Not Match. CrAmount = ${totalCr}, DRAmount = ${totalDr}`,
                ],
            });
        }
        console.log('Update Transaction Rows Amount Hook Working ');
        // throw new Error('before');
        return previousData;
    }
}
