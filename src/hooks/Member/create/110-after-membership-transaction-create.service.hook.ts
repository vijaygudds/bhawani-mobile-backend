import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from 'src/transaction/transaction.service';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Member } from 'src/models/Member';
import { CreateMemberDTO } from './member-create.dto';
import { AccountService } from 'src/account/account.service';
import { ADMINSSION_FEE_ACCOUNT, SPACE } from 'src/dto/constants';

@Injectable()
export class CreateMemberShipTransactionMemberOnCreate extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Member, CreateMemberDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<Member, CreateMemberDTO>> {
        await this._validateData(previousData.data, CreateMemberDTO);

        console.log('creating member transaction');
        const debitAccount = await this.accountService.getAccountById(
            previousData.data.debit_account_id,
            transaction,
        );
        const narration =
            'Member Registration Fees For ' +
            SPACE +
            previousData.modelInstance.member_no +
            SPACE +
            previousData.modelInstance.name +
            SPACE +
            `[ ${previousData.modelInstance.FatherOrHusbandName} ]`;
        const transaction_reference_type =
            debitAccount?.scheme_name === 'Cash Account' ? 'cash' : null;
        // console.log('debitAccount?.scheme_name', debitAccount?.scheme_name);
        // console.log('transaction_reference_type', transaction_reference_type);
        // throw new Error('member create');
        const trans = this.transactionService.createNewTransaction(
            3,
            previousData.data.branch_id,
            narration,
            previousData.user.workingDate.toString(false),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
            transaction_reference_type,
        );
        await trans.addDebitAccount(debitAccount.AccountNumber, 10);

        await trans.addCreditAccount(
            previousData.user.branch.Code + SPACE + ADMINSSION_FEE_ACCOUNT,
            10,
        );

        console.log('executing member transaction');
        await trans.execute();
        console.log('created member transaction');
        return previousData;
    }
}
