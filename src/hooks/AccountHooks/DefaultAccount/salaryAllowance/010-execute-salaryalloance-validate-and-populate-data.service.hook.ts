import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import {
    CASH_ACCOUNT,
    SPACE,
    TRA_BANK_DEPOSIT,
    TRA_SALARY_AND_ALLOWENCES,
} from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { DefaultAccountSalaryAllowanceDataDTO } from './salary-account-salary-allowance.dto';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ValidateSalaryAllowanceAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountSalaryAllowanceDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountSalaryAllowanceDataDTO,
            UserDTO
        >
    > {
        console.log('previousData.data.gstEntry  ===  ', previousData.data);

        await this.validateData(
            previousData.data,
            DefaultAccountSalaryAllowanceDataDTO,
        );

        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        let crAmount = 0;
        const narration = previousData.data.narration;
        // if (!narration)
        //     narration =
        //         'Being cash deposited in ' +
        //         SPACE +
        //         previousData.modelInstance.AccountNumber +
        //         SPACE +
        //         'By';
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(
                TRA_SALARY_AND_ALLOWENCES,
            ),
            previousData.user.branch_id,
            narration,
            previousData.user.workingDate.toString(),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
        );
        // const branchCode = previousData.user.branch.Code; /* .$get('branch')) */
        // .Code;
        if (previousData.data.net_salary) {
            await trans.addCreditAccount(
                previousData.data.submitted_account.AccountNumber,
                previousData.data.submit_amount,
            );
            crAmount += previousData.data.submit_amount;
            console.log('NET === ', crAmount);
        }
        if (previousData.data.tds) {
            await trans.addCreditAccount(
                previousData.data.tds_account.AccountNumber,
                previousData.data.tds,
            );
            crAmount += previousData.data.tds;
            console.log('TDS === ', crAmount);
        }
        if (previousData.data.pf) {
            await trans.addCreditAccount(
                previousData.user.branch.Code + SPACE + 'PF ACCOUNT',
                previousData.data.pf,
            );
            crAmount += previousData.data.pf;
            console.log('PF === ', crAmount);
        }
        if (previousData.data.esi) {
            await trans.addCreditAccount(
                previousData.user.branch.Code + SPACE + 'ESI ACCOUNT',
                previousData.data.esi,
            );
            crAmount += previousData.data.esi;
            console.log('ESI === ', crAmount);
        }
        if (previousData.data.security_amount) {
            await trans.addCreditAccount(
                previousData.data.security_account.AccountNumber,
                previousData.data.security_amount,
            );
            crAmount += previousData.data.security_amount;
            console.log('Security === ', crAmount);
        }
        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            previousData.data.net_salary,
        );
        console.log('NET Amount===', previousData.data.net_salary);
        console.log('DR Amount===', crAmount);
        if (previousData.data.net_salary > crAmount) {
            throw new ValidationException({
                net_salary: ['CR DR Must be Same'],
            });
        }
        await trans.execute();

        return previousData;
    }
}
