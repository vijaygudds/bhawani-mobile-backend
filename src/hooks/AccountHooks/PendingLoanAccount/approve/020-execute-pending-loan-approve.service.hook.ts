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
        @InjectModel(LoanAccount) private loanAccountModel: typeof LoanAccount,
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
        // console.log('creating new account with data', PendingLoanModel.toJSON());

        const AccountNumber = await this.accountService.getNewAccountNumber(
            PendingLoanModel.branch_id,
            PendingLoanModel.account_type,
            ACCOUNT_CODE[PendingLoanModel.account_type],
            transaction,
        );
        // console.log('previousData.modelInstance.toJSON() => ', previousData.modelInstance.toJSON());
        const loanData = {
            ...previousData.modelInstance.toJSON(),
            AccountNumber,
            bike_surrendered_on: null,
            bike_surrendered: false,
            legal_filing_date: null,
            approved_by_id: previousData.user.id,
            // debit_account_id:
            //     previousData.modelInstance.extra_info.loan_from_account,
        };

        delete loanData.id;
        delete loanData.LoanInsurranceMonth;
        delete loanData.LoanInsurranceYear;
        console.log('loanData => ', loanData);
        await this.qnatkControllerService.addNew<UserDTO>(
            'LoanAccount',
            loanData,
            previousData.user,
            transaction,
        );

        previousData.modelInstance.is_approved = true;
        await previousData.modelInstance.save();
        return previousData;
    }
}
