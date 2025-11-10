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
    TRA_EXCESS_AMOUNT_REVERT,
    TRA_FD_ACCOUNT_AMOUNT_WITHDRAWAL,
    TRA_INTEREST_POSTING_IN_FIXED_ACCOUNT,
    TRA_INTEREST_POSTING_IN_RECURRING,
} from 'src/dto/constants';

@Injectable()
export class ValidatePreMatureAccountDataAndCreateFDDepositTransaction extends BaseHook {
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
        console.log('FD Premature Data ===  ', previousData.data);

        await this._validateData(previousData.data, PreMatureAccountDataDTO);
        // throw new Error('sdfsdlfjflfjdlfj');
        await this.accountService.preMature(
            previousData.modelInstance,
            previousData,
            TRA_INTEREST_POSTING_IN_FIXED_ACCOUNT,
            TRA_EXCESS_AMOUNT_REVERT,
            TRA_FD_ACCOUNT_AMOUNT_WITHDRAWAL,
            transaction,
        );
        previousData.modelInstance.ActiveStatus = false;
        previousData.modelInstance.MaturedStatus = true;
        await previousData.modelInstance.save({ transaction });
        await previousData.modelInstance.reload({ transaction });
        return previousData;
    }
}
