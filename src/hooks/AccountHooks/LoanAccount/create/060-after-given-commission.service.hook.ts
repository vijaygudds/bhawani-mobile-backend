import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Agent from 'src/models/Agent';
import { AgentCadreService } from 'src/agents/agent-cadre.service';
import { InjectModel } from '@nestjs/sequelize';
import Premium from 'src/models/Premium';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';

@Injectable()
export class GivenCommissionAfterCreateLoanAccount extends BaseHook {
    priority = 5;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private agentCadreService: AgentCadreService,
        @InjectModel(Agent) private agentModel: typeof Agent,
        @InjectModel(Premium) private premiumModel: typeof Premium,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
        originalData: AfterActionExecuteParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        extraInfo: any,
        passedExtraData: Record<string, any> | undefined,
    ): Promise<
        AfterActionExecuteParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >
    > {
        console.log('In Given COmmmission');
        const allPaidNonCollectedPremiums = await this.premiumModel.findAll({
            where: {
                account_id: previousData.modelInstance.id,
                AgentCollectionChargesSend: 0,
                Paid: {
                    [Op.not]: 0, // Assuming you want to exclude where Paid is not 0
                },
                PaidOn: {
                    [Op.not]: null,
                },
            },
            transaction,
        });
        const agentCommission = previousData.data.extra_info.commission as any;
        console.log('agentCommission===///', agentCommission);
        if (agentCommission) {
            // throw new Error('agentCommission' + agentCommission);
            // agentCommission = (previousData.data.scheme_json as any)
            //     .AccountOpenningCommission;
            const commission =
                (previousData.modelInstance.Amount * agentCommission) / 100.0;
            console.log('Amount ===///', previousData.modelInstance.Amount);
            console.log('commission ===///', commission);
            const commissionForThisAgent = Math.round(commission * 100) / 100;
            console.log('commissionForThisAgent===///', commissionForThisAgent);
            console.log('Agent===///', previousData.modelInstance.agent_id);
            if (!commissionForThisAgent) return;
            console.log('Loan Account ==> ', previousData.modelInstance.Amount);
            console.log('commmission hai ');
            await this.agentCadreService.giveCommissionChargesOnLoanAgent(
                previousData.modelInstance,
                previousData.user,
                previousData.modelInstance.agent_id,
                commissionForThisAgent,
                transaction,
                previousData.data.transaction_uuid,
            );
        }
        return previousData;
    }
}
