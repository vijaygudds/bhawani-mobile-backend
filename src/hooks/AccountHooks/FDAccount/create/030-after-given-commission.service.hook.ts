import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { OPENING_COMMISSION } from 'src/dto/constants';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';
import { FDAccountCreateDataDTO } from './FD-account-create.dto';
import { AgentCadreService } from 'src/agents/agent-cadre.service';
import { InjectModel } from '@nestjs/sequelize';
import Agent from 'src/models/Agent';

@Injectable()
export class CreateDefaultTransactionFDAccountOnCreate extends BaseHook {
    priority = 4;

    constructor(
        private transactionService: TransactionService,
        private agentCadreService: AgentCadreService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Agent) private agentModel: typeof Agent,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            FDAccount,
            FDAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<FDAccount, FDAccountCreateDataDTO>> {
        await this._validateData(previousData.data, FDAccountCreateDataDTO);
        if (previousData.modelInstance.agent_id) {
            const AccountOpenningCommission = previousData.modelInstance
                .scheme_json.AccountOpenningCommission as string;

            let commissionAmount = this.agentCadreService.getCommission(
                AccountOpenningCommission,
                OPENING_COMMISSION,
            );
            commissionAmount =
                (commissionAmount * previousData.modelInstance.Amount) / 100.0;

            const commissionForThisAgent =
                await this.agentCadreService.distributeCommission(
                    previousData.modelInstance,
                    previousData.user,
                    previousData.modelInstance.agent_id,
                    commissionAmount,
                    transaction,
                    previousData.data.transaction_uuid,
                );

            // const crpb = previousData.modelInstance.scheme_json.CRPB as number;
            // const amount = previousData.modelInstance.Amount;
            // const agent = await this.agentModel.findOne({
            //     where: { id: previousData.modelInstance.agent_id },
            // });

            // agent.current_individual_crpb = agent.current_individual_crpb + (crpb * amount) / 100.0;
            // agent.CumulativeBusinessCreditPoints = agent.CumulativeBusinessCreditPoints + (crpb * amount) / 100.0;
            // await agent.save({
            //     transaction,
            // });
            // const trans = this.transactionService.createNewTransaction(
            //     await this.transactionService.getTransactionTypeId(TRA_ACCOUNT_OPEN_AGENT_COMMISSION),
            //     previousData.data.branch_id,
            //     'Agent Account openning commision for' + SPACE + previousData.modelInstance.AccountNumber,
            //     previousData.user.workingDate.toString(),
            //     previousData.user.id,
            //     false,
            //     transaction,
            //     previousData.modelInstance.id,
            // );
            // const debitAccount = await this.accountService.getAccountByAccountNumber(
            //     previousData.user.branch.Code + SPACE + COMMISSION_PAID_ON + SPACE + previousData.modelInstance.scheme_name,
            //     transaction,
            // );
            // await trans.addDebitAccount(debitAccount.AccountNumber, commissionForThisAgent);
            // const tdsAccount = await this.accountService.getAccountByAccountNumber(
            //     previousData.user.branch.Code + SPACE + BRANCH_TDS_ACCOUNT,
            //     transaction,
            // );
            // const tdsPercentage = 5;
            // const tdsAmount = Math.round(((commissionForThisAgent * tdsPercentage) / 100) * 100) / 100;
            // const agentAmount = commissionForThisAgent - tdsAmount;

            // await trans.addCreditAccount(previousData.modelInstance.AccountNumber, previousData.data.Amount);

            // await trans.execute();
        }
        return previousData;
    }
}
