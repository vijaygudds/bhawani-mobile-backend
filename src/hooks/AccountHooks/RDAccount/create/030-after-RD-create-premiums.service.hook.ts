import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { PREMIUM_COMMISSION } from 'src/dto/constants';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { RDAccountCreateDataDTO } from './RD-account-create.dto';
import Premium from 'src/models/Premium';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from '../../../../helper/helper.service';
import { AgentCadreService } from 'src/agents/agent-cadre.service';

@Injectable()
export class CreatePremiumsInTableOnRDAccountOnCreate extends BaseHook {
    priority = 4;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private helperService: HelperService,
        private agentCadreService: AgentCadreService,
        @InjectModel(Premium) private premiumModel: typeof Premium,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            RDAccount,
            RDAccountCreateDataDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<RDAccount, RDAccountCreateDataDTO>> {
        await this._validateData(previousData.data, RDAccountCreateDataDTO);
        const applicableDate = previousData.user.workingDate;
        const dayOfMonth = new Date(applicableDate);
        const applicableDateDay = dayOfMonth.getDate();

        console.log('applicableDate', applicableDate);
        console.log('Full Year applicableDate', applicableDate.getFullYear());
        console.log('Month applicableDate', applicableDate.getMonth() + 1);
        console.log('dayOfMonth', dayOfMonth);
        console.log('applicableDateDay user date', applicableDateDay);

        let emiStartDate = this.helperService.dateSystem(
            new Date(
                applicableDate.getFullYear(),
                applicableDate.getMonth(),
                applicableDateDay,
            ),
        );

        // Get premium mode and other required details
        const premiumMode = previousData.modelInstance.scheme_json
            .PremiumMode as string;
        const NumberOfPremiums = previousData.modelInstance.scheme_json
            .NumberOfPremiums as number;
        const AccountOpenningCommission = previousData.modelInstance.scheme_json
            .AccountOpenningCommission as string;
        const CollectorCommissionRate = previousData.modelInstance.scheme_json
            .CollectorCommissionRate as string;

        for (let i = 1; i <= NumberOfPremiums; i++) {
            if (i > 1) {
                emiStartDate = this.helperService.addPremiumModeInterval(
                    emiStartDate,
                    premiumMode,
                    applicableDateDay,
                );
            }
            await this.premiumModel.create(
                {
                    created_at: previousData.user.workingDate.toString(),
                    updated_at: previousData.user.workingDate.toString(),
                    account_id: previousData.modelInstance.id,
                    Amount: previousData.data.Amount,
                    DueDate: emiStartDate.toString(),
                    AgentCommissionPercentage:
                        this.agentCadreService.getCommission(
                            AccountOpenningCommission,
                            PREMIUM_COMMISSION,
                            i,
                        ),

                    AgentCollectionChargesPercentage:
                        this.agentCadreService.getCommission(
                            CollectorCommissionRate,
                            PREMIUM_COMMISSION,
                            i,
                        ),
                },
                {
                    transaction,
                },
            );
        }

        console.log('NumberOfPremiums => ', NumberOfPremiums);
        return previousData;
    }
}
