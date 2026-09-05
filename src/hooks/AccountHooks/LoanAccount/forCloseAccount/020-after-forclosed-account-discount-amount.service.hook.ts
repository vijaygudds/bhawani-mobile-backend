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
import { AccountForCloseDataDTO } from '../../account-forclose.dto';
import { TRA_DISCOUNT, TRA_JV_ENTRY } from 'src/dto/constants';

@Injectable()
export class AfterForClosedCheckDiscountAmount extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteParams<LoanAccount>> {
        // console.log('Discount', previousData.data.discount);
        // console.log('previous Data ', previousData.data);
        // throw new Error('Discount Page');
        await previousData.modelInstance.reload({ transaction });
        const currentCr = Number(
            previousData.modelInstance.CurrentBalanceCr ?? 0,
        );
        const currentDr = Number(
            previousData.modelInstance.CurrentBalanceDr ?? 0,
        );
        const openingCr = Number(
            previousData.modelInstance.OpeningBalanceCr ?? 0,
        );
        const openingDr = Number(
            previousData.modelInstance.OpeningBalanceDr ?? 0,
        );

        const AccountBalance: number =
            currentDr + openingDr - currentCr + openingCr;

        const forcloseAccountAmount: number = Number(
            previousData.data.forecloseAmount ?? 0,
        );

        let discount = 0;

        if (AccountBalance > 0) {
            discount = AccountBalance;
        }

        if (previousData.data.isDealerForClose) {
            discount = 0;
        }
        console.log('Balance', previousData.data.balance);
        console.log('Account Balance', AccountBalance);
        console.log('forcloseAccountAmount', forcloseAccountAmount);
        console.log('Discount', discount);
        console.log('Forclose Discount uuid before', previousData.data.uuid);
        // if (!discount) return previousData;
        // console.log(
        //     'previousData.modelInstance.AccountNumber',
        //     previousData.data.debit_account,
        // );
        let branchCode = previousData.user.branch?.Code;
        if (!branchCode)
            branchCode = (await previousData.modelInstance.$get('branch')).Code;
        const discountAccount =
            await this.accountService.getAccountByAccountNumber(
                branchCode + ' DISCOUNT PAID',
                transaction,
            );
        // throw new Error('discount');
        const narration = `BEING DISCOUNT PAID TO ${previousData.modelInstance.AccountNumber}`;
        if (discount > 0) {
            const trans = this.transactionService.createNewTransaction(
                await this.transactionService.getTransactionTypeId(
                    TRA_DISCOUNT,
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
                previousData.data.transaction_uuid,
            );
            // const debitAccount =
            //     await this.accountService.getAccountByAccountNumber(
            //         previousData.user.branch.Code + CASH_ACCOUNT,
            //         transaction,
            //     );
            await trans.addDebitAccount(
                discountAccount.AccountNumber,
                discount,
            );
            await trans.addCreditAccount(
                previousData.modelInstance.AccountNumber,
                discount,
            );
            previousData.data.transaction_uuid = trans.uuid;
            console.log('Forclose Discount uuid after', previousData.data.uuid);

            previousData.data.transaction_id = await trans.execute();
        }
        await previousData.modelInstance.reload({ transaction });

        const drBalance = previousData.modelInstance.CurrentBalanceDr;
        const crBalance = previousData.modelInstance.CurrentBalanceCr;
        const balance = drBalance - crBalance;
        console.log('drBalance  ', drBalance);
        console.log('crBalance  ', crBalance);
        console.log('balance  ', balance);
        if (balance === 0) {
            console.log(' in if balance');
            previousData.modelInstance.ActiveStatus = false;
            previousData.modelInstance.inactive_date =
                previousData.user.workingDate.getDate();
            previousData.modelInstance.MaturedStatus = true;
            await previousData.modelInstance.save({ transaction });
        }
        // throw new Error('Discountcsdfd');
        return previousData;
    }
}
