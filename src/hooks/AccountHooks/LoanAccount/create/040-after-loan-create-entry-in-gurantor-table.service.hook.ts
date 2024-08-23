import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import AccountGuarantors from 'src/models/AccountGuarantor';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { UserDTO } from '../../../../dto/user-token.dto';

@Injectable()
export class DoEntryInGuarantorsTableOnLoanAccountCreate extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountGuarantors)
        private accountGuarantor: typeof AccountGuarantors,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'Entering Guarantors data => ',
            previousData.data.extra_info.guarantors,
        );
        previousData.data = await this._validateData(
            previousData.data,
            PendingLoanAccountCreateDataDTO,
        );
        try {
            for (const guarantors of previousData.data.extra_info.guarantors) {
                if (!guarantors || !guarantors.id) continue;
                // if (!guarantors) continue;
                await this.accountGuarantor.create(
                    {
                        account_id: previousData.modelInstance.id,
                        member_id: guarantors.id,
                    },
                    {
                        transaction,
                    },
                );
            }
        } catch (error) {
            throw error;
        }
        return previousData;
    }
}
