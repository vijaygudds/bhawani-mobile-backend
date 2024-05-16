import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { AccountPenaltyDataDTO } from '../../account-penalty.dto';
import { NewOrRenewLoanAccountDTO } from './renew-loan-account-insurance.dto';
import { InjectModel } from '@nestjs/sequelize';
import { MemberInsurance } from 'src/models/MemberInsurance';
import { HelperService } from 'src/helper/helper.service';

@Injectable()
export class NewOrRenewInsuranceOnLoanAccount extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private helperService: HelperService,
        @InjectModel(MemberInsurance)
        private insuranceModel: typeof MemberInsurance,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            LoanAccount,
            NewOrRenewLoanAccountDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<LoanAccount, NewOrRenewLoanAccountDTO, UserDTO>
    > {
        await this.validateData(previousData.data, NewOrRenewLoanAccountDTO);
        console.log(
            'Loan Member Insurance => previousData => ',
            previousData.data,
        );

        const { renewAccounts } = previousData.data;
        console.log('renewAccounts===>', renewAccounts);
        const memberInsuranceIds = [];
        for (const record of renewAccounts) {
            console.log('record=====>   ', record);
            const accountId = record.id;
            const memberId = record.member_id;

            const insuranceDate = new Date(previousData.data.insurance_date);

            const nextInsuranceDueDate = this.helperService
                .dateSystem(previousData.data.insurance_date)
                .addYears(previousData.data.insurance_duration)
                .toString();

            console.log('nextInsuranceDueDate', nextInsuranceDueDate);
            console.log(
                'insuranceDuration',
                previousData.data.insurance_duration,
            );
            await this.insuranceModel.create(
                {
                    member_id: memberId,
                    accounts_id: accountId,
                    name: '-',
                    insurance_start_date:
                        previousData.data.insurance_date.toString(),
                    insurance_duration: previousData.data.insurance_duration,
                    narration: previousData.data.narration,
                    next_insurance_due_date: nextInsuranceDueDate,
                },
                { transaction },
            );
            console.log('memberInsurance===>', record.memberInsurance);
            memberInsuranceIds.push(record.memberInsurance[0].id);

            console.log(
                'memberInsuranceIdscdsjfdhfjkd ===>',
                memberInsuranceIds,
            );
        }
        if (memberInsuranceIds.length > 0) {
            // throw new Error(`In Member Insunrace`);
            await MemberInsurance.update(
                { is_renew: 1 },
                {
                    where: {
                        id: memberInsuranceIds,
                    },
                    transaction,
                },
            );
        }
        // throw new Error(`Loan Member`);

        return previousData;
    }
}
