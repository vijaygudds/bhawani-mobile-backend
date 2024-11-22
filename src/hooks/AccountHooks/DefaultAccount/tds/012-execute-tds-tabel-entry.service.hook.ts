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
import SavingAccount from 'src/models/Accounts/Saving/SavingAccount';
import Agent from 'src/models/Agent';

@Injectable()
export class ValidateDefaultAccountDataAndCreateTDSTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(AgentTDS)
        private agentTDSModel: typeof AgentTDS,
        @InjectModel(Agent)
        private agentModel: typeof Agent,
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
        await this._validateData(previousData.data, DefaultAccountTDSDataDTO);
        // console.log('previousModelInstance-deposit => ', previousData.data);
        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;
        let relatedAccountID = 0;
        if (
            previousData.modelInstance.AccountNumber ===
            branchCode + SPACE + 'TDS RENT'
        ) {
            const relatedAccount =
                await this.accountService.getAccountByAccountNumber(
                    branchCode + SPACE + 'TDS RENT',
                    transaction,
                );
            if (relatedAccount) {
                relatedAccountID = relatedAccount.id;
            }
        }
        let narration = previousData.data.narration;
        if (!narration)
            narration =
                'Being TDS Amount Deducted From' +
                SPACE +
                previousData.data.credit_account.AccountNumber;
        //TRA_JV_ENTRY type transaction
        const agent = await this.agentModel.findOne({
            where: {
                account_id: previousData.data.credit_account.id,
                ActiveStatus: true,
            },
            transaction,
        });

        let tdsEntryTotalCommission = 0;
        let tdsEntryTotalGSt = 0;

        // console.log('agent', agent);
        await this.agentTDSModel.create(
            {
                agent_id: agent ? agent.id : null,
                related_account_id: relatedAccountID ? relatedAccountID : null,
                account_id: previousData.data.credit_account.id,
                created_at: previousData.user.workingDate.toString(),
                remark: narration,
                total_commission:
                    previousData.data.credit_amount -
                    previousData.data.gst_amount,
                tds: previousData.data.tds,
                tds_for: previousData.data.tds_for,
                net_commission:
                    previousData.data.credit_amount - previousData.data.tds,
                gst: previousData.data.gst_amount,
                member_id: previousData.data.credit_account.member.id,
                related_branch_id: previousData.data.tds_account
                    ? previousData.data.tds_account.branch_id
                    : previousData.user.branch_id,
                saving_branch_id: previousData.data.credit_account.branch_id,
                transaction_id: previousData.data.transaction_id,
            },
            {
                transaction,
            },
        );
        return previousData;
    }
}
