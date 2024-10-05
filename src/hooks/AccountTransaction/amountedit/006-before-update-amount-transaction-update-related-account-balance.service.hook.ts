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
        @InjectModel(Account)
        private accountModel: typeof Account,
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
        if (updateTransactionRows && updateTransactionRows.length > 0) {
            for (const relatedRowTrn of updateTransactionRows) {
                console.log('this.accountModel', relatedRowTrn.account);
                const prevTr = await this.rowModel.findOne({
                    where: { id: relatedRowTrn.id },
                    transaction,
                });
                const account = await this.accountModel.findOne({
                    where: { id: relatedRowTrn.account.id },
                    transaction,
                });
                console.log('account ===> ', account);
                if (account) {
                    let crBalance = account.CurrentBalanceCr;
                    let drBalance = account.CurrentBalanceDr;
                    console.log('crBalance fist account', crBalance);
                    console.log('DrBalance fist account', drBalance);
                    crBalance = crBalance - prevTr.amountCr;
                    drBalance = drBalance - prevTr.amountDr;
                    console.log('crBalance after less prev tr', crBalance);
                    console.log('DrBalance after less prev tr', drBalance);
                    crBalance = crBalance + relatedRowTrn.amountCr;
                    drBalance = drBalance + relatedRowTrn.amountDr;
                    console.log('crBalance after add new tr', crBalance);
                    console.log('DrBalance after add new tr', drBalance);
                    account.CurrentBalanceCr = crBalance;
                    account.CurrentBalanceDr = drBalance;
                    await account.save({ transaction });
                }
            }
        }
        // console.log(totalDr, totalCr);
        // if (totalCr !== totalDr) {
        //     throw new ValidationException({
        //         amountCr: [
        //             `Cannot Update this Transaction.`,
        //             `CR AND DR Not Match. CrAmount = ${totalCr}, DRAmount = ${totalDr}`,
        //         ],
        //     });
        // }
        console.log('Update Transaction Rows Amount Hook Working ');
        // throw new Error('before 006');
        return previousData;
    }
}
