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
import { InjectModel } from '@nestjs/sequelize';
import AgentTDS from 'src/models/AgentTDS';
import Account from 'src/models/Account';

@Injectable()
export class ValidateSalaryAllowanceAccountDataAndCreateDepositTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(AgentTDS)
        private agentTDSModel: typeof AgentTDS,
        @InjectModel(Account)
        private savingModel: typeof Account,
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
        // console.log('previousData.data.gstEntry  ===  ', previousData.data);

        await this._validateData(
            previousData.data,
            DefaultAccountSalaryAllowanceDataDTO,
        );
        if (previousData.data.LockingStatus) {
            console.log(
                'previousData.data.LockingStatus',
                previousData.data.submitted_account,
            );
            await this.savingModel.update(
                {
                    LockingStatus: previousData.data.LockingStatus,
                    locking_type: 'Financial Irregularities',
                    lock_status_changed_reason:
                        previousData.data.lock_status_changed_reason,
                },
                {
                    where: {
                        id: previousData.data.submitted_account.id,
                    },
                    transaction, // Pass the transaction object
                },
            );
        }
        // console.log(
        //     'previousModelInstance-deposit => ',
        //     previousData.modelInstance,
        // );
        const round2 = (n: number) =>
            Math.round((Number(n) + Number.EPSILON) * 100) / 100;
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
            previousData.user.workingDate.toString(false),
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
        console.log('DR Amount===', round2(crAmount));

        if (round2(previousData.data.net_salary) !== round2(crAmount)) {
            throw new ValidationException({
                net_salary: ['CR DR Must be Same'],
            });
        }
        // throw new Error('salary entry test');
        const tdsTransactionId = await trans.execute();
        if (previousData.data.tds) {
            await this.agentTDSModel.create(
                {
                    account_id: previousData.data.tds_account.id,
                    created_at: previousData.user.workingDate.toString(),
                    remark: previousData.data.narration,
                    total_commission: previousData.data.net_salary,
                    tds: previousData.data.tds,
                    tds_for: 'Salary',
                    net_commission: 0,
                    gst: 0,
                    member_id: 0,
                    related_branch_id: previousData.modelInstance.branch_id,
                    saving_branch_id: previousData.data.tds_account.branch_id,
                    transaction_id: tdsTransactionId,
                },
                {
                    transaction,
                },
            );
        }

        return previousData;
    }
}
