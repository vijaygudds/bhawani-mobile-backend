import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { InjectModel } from '@nestjs/sequelize';
import { MemberInsurance } from 'src/models/MemberInsurance';
import { HelperService } from 'src/helper/helper.service';
import { NewOrRenewLoanAccountDTO } from '../renewInsurance/renew-loan-account-insurance.dto';
import { NewOrRenewLoanLegalAccountDTO } from './renew-loan-legal-account-insurance.dto';
import { MEMBER_TYPES } from 'src/dto/constants';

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
            NewOrRenewLoanLegalAccountDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            LoanAccount,
            NewOrRenewLoanLegalAccountDTO,
            UserDTO
        >
    > {
        await this._validateData(
            previousData.data,
            NewOrRenewLoanLegalAccountDTO,
        );
        console.log(
            'Loan Member Insurance => previousData => ',
            previousData.data,
        );
        // throw new Error('Invalid');
        const { renewAccounts } = previousData.data;
        console.log('renewAccounts===>', renewAccounts);
        const memberInsuranceIds = [];
        for (const record of renewAccounts) {
            console.log('record=====>   ', record);
            const accountId = record.id;
            const caseOn = record?.legalCase[0]?.case_on;
            let memberId = record.member_id;
            if (caseOn === 'Guarantor') {
                memberId = record?.guarantors[0]?.member_id;
            }
            console.log('caseOn', caseOn);
            // console.log('record?.guarantor', record?.guarantors);
            console.log('member_id', memberId, record.member_id);
            const insuranceDate = new Date(previousData.data.insurance_date);
            insuranceDate.setHours(0, 0, 0, 0); // Time ko 00:00:00.000 kar do

            const insuranceDateOnly = insuranceDate.toISOString().split('T')[0];
            console.log('Insurance already exists for:', insuranceDate);
            console.log('insuranceDateOnly:', insuranceDateOnly);
            // **CHECK IF ALREADY EXISTS** - Yeh add karo
            const existingInsurance = await this.insuranceModel.findOne({
                where: {
                    member_id: memberId,
                    accounts_id: accountId,
                    insurance_start_date: insuranceDate,
                    is_renew: 0,
                },
                order: [['id', 'DESC']],
                transaction,
            });

            // Agar already exist karti hai toh skip karo
            console.log('existingInsurance:', existingInsurance);
            // throw new Error('sdlkjfls');
            if (existingInsurance) {
                console.log('Insurance already exists for:', {
                    memberId,
                    accountId,
                });
                continue;
            }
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
                    is_renew: 0,
                },
                { transaction },
            );
            console.log('memberInsurance===>', record.memberInsurance);
            if (record.memberInsurance[0]) {
                memberInsuranceIds.push(record.memberInsurance[0].id);
            }

            console.log(
                'memberInsuranceIdscdsjfdhfjkd ===>',
                memberInsuranceIds,
            );
        }
        await MemberInsurance.update(
            { is_renew: 1 }, // Set the is_renew field to 1
            {
                where: {
                    id: {
                        [Op.in]: memberInsuranceIds, // Use Sequelize's IN operator
                    },
                },
                transaction, // Pass the transaction object
            },
        );
        // throw new Error(`Loan Member`);

        return previousData;
    }
}
