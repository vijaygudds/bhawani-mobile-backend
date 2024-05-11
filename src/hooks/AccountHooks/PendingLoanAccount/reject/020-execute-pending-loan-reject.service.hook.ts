import { Injectable } from '@nestjs/common';

import { ActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import LoanAccount from '../../../../models/Accounts/Loan/LoanAccount';
import PendingLoanAccount from '../../../../models/Accounts/Loan/PendingLoanAccount';
import { PendingLoanAccountCreateDataDTO } from '../create/Pending-Loan-account-create.dto';
import { ACCOUNT_CODE } from '../../../../dto/constants';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';

@Injectable()
export class ValidateSMAccountData extends BaseHook {
    priority = 1;

    constructor(
        private accountService: AccountService,
        @InjectModel(PendingLoanAccount)
        private rejectModel: typeof PendingLoanAccount,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<
            PendingLoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        ActionExecuteParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >
    > {
        const PendingLoanModel = previousData.modelInstance;
        console.log('creating new account with data', PendingLoanModel.id);
        // throw new Error('reject new');

        const rejectLoan = await this.rejectModel.findOne({
            where: { id: PendingLoanModel.id },
            transaction,
        });
        if (rejectLoan) {
            await rejectLoan.destroy({ transaction });
        }
        return previousData;
    }
}
