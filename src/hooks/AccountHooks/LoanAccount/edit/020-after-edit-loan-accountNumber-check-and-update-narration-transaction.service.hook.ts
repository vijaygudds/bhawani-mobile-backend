import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { FilesService } from '../../../../files/files.service';
import { Transaction } from 'sequelize';
import DDSAccount from 'src/models/Accounts/DDS/DDSAccount';
import { AccountService } from 'src/account/account.service';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import CurrentAccount from 'src/models/Accounts/Current/CurrentAccount';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';

@Injectable()
export class AfterChangeLoanAccountNumberCheckAndUpdateRelatedFirstTransactionNarration extends BaseHook {
    priority = 3;

    constructor(private accountService: AccountService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<LoanAccount>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log(
            'previousData.modelInstance',
            previousData.modelInstance.AccountNumber,
        );
        console.log('previousData.data', previousData.data.AccountNumber);

        if (
            previousData.modelInstance.AccountNumber !==
            previousData.data.AccountNumber.trim()
        ) {
            await this.accountService.editAccountNumber(
                previousData.modelInstance.id,
                previousData.data.AccountNumber,
                transaction,
            );
        }

        // throw new Error('DDS previousData.files');

        return previousData;
    }
}
