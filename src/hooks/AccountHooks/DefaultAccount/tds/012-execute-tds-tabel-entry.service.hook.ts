import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { SPACE, TRA_TDS } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { DefaultAccountTDSDataDTO } from './tds-account.dto';
import AgentTDS from 'src/models/AgentTDS';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class ValidateDefaultAccountDataAndCreateTDSTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(AgentTDS)
        private agentTDSModel: typeof AgentTDS,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountTDSDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountTDSDataDTO,
            UserDTO
        >
    > {
        await this.validateData(previousData.data, DefaultAccountTDSDataDTO);

        let narration = previousData.data.narration;
        if (!narration)
            narration =
                'Being TDS Amount Deducted From' +
                SPACE +
                previousData.data.credit_account.AccountNumber;
        //TRA_JV_ENTRY type transaction
        await this.agentTDSModel.create(
            {
                account_id: previousData.data.credit_account.id,
                created_at: previousData.user.workingDate.toString(),
                remark: narration,
                total_commission: previousData.data.credit_amount,
                tds: previousData.data.tds,
                net_commission:
                    previousData.data.credit_amount - previousData.data.tds,
                gst: previousData.data.gst_amount,
            },
            {
                transaction,
            },
        );
        return previousData;
    }
}
