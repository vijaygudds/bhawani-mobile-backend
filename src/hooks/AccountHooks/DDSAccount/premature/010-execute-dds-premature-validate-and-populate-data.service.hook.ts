import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { UserDTO } from 'src/dto/user-token.dto';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { PreMatureAccountDataDTO } from '../../premature-rd-account.dto';
import {
    TRA_DDS_ACCOUNT_AMOUNT_WITHDRAWAL,
    TRA_EXCESS_AMOUNT_REVERT,
    TRA_INTEREST_POSTING_IN_DDS,
    TRA_INTEREST_POSTING_IN_RECURRING,
} from 'src/dto/constants';

@Injectable()
export class ValidatePreMatureAccountDataAndCreateDDSDepositTransaction extends BaseHook {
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
            RDAccount,
            PreMatureAccountDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<RDAccount, PreMatureAccountDataDTO, UserDTO>
    > {
        console.log('previousData ===  ', previousData.data);

        await this._validateData(previousData.data, PreMatureAccountDataDTO);
        await this.accountService.preMature(
            previousData.modelInstance,
            previousData,
            TRA_INTEREST_POSTING_IN_DDS,
            TRA_EXCESS_AMOUNT_REVERT,
            TRA_DDS_ACCOUNT_AMOUNT_WITHDRAWAL,
            transaction,
        );
        previousData.modelInstance.ActiveStatus = false;
        previousData.modelInstance.MaturedStatus = true;
        await previousData.modelInstance.save({ transaction });
        await previousData.modelInstance.reload({ transaction });
        // throw new Error('sdfsdlfjflfjdlfj');
        return previousData;
    }
}
