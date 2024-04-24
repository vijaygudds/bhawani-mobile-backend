import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';
import { UserDTO } from '../../../dto/user-token.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import {
    INTEREST_PAID_ON,
    TRA_EXCESS_AMOUNT_REVERT,
    TRA_INTEREST_POSTING_IN_RECURRING,
    TRA_RECURRING_ACCOUNT_AMOUNT_DEPOSIT,
} from '../../../dto/constants';
import { TransactionService } from '../../../transaction/transaction.service';

@Hook(HookNames.BRANCH_GENERAL_DAILY_CLOSING)
@Injectable()
export class DailyGeneralCLosingCreateTempTables extends BaseHook {
    constructor(
        private sequelize: Sequelize,
        private transactionService: TransactionService,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingDailyDTO, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        await this.validateData(previousData.data, ClosingDailyDTO);
        // const onDate = previousData.data.closing_date;
        // const branch_id = previousData.data.branch_id;

        return previousData;
    }
}
