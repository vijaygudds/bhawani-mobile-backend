import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TRA_INTEREST_POSTING_IN_RECURRING } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AgentCadreService } from 'src/agents/agent-cadre.service';
import { InjectModel } from '@nestjs/sequelize';
import Premium from 'src/models/Premium';
import { HelperService } from '../../../../helper/helper.service';
import { AccountTransactionRow } from '../../../../models/AccountTransactionRow';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { AccountDepositDataDTO } from '../../account-deposit.dto';

@Injectable()
export class AdjustPremiumAfterDepositTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        private agentCadreService: AgentCadreService,
        private helperService: HelperService,
        @InjectModel(Premium) private premiumModel: typeof Premium,
        @InjectModel(AccountTransactionRow)
        private transactionRowModel: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            RDAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<RDAccount, AccountDepositDataDTO, UserDTO>
    > {
        const asOnDate = previousData.user.workingDate.toString();
        console.log('In deposit 3 hooks');
        const paidPremiumCount = await this.accountService.getPaidPremiumsCount(
            previousData.modelInstance,
            null,
            transaction,
        );
        console.log(
            'In deposit 3 hooks paidPremiumCount==>  ',
            paidPremiumCount,
        );
        // const PremiumAmountAdjusted: number = paidPremiumCount * this['Amount'];
        const totalInterestPaid = await this.accountService.interestPaid(
            previousData.modelInstance,
            asOnDate,
            TRA_INTEREST_POSTING_IN_RECURRING,
            transaction,
        );
        console.log(
            'In deposit 3 hooks totalInterestPaid==> ',
            totalInterestPaid,
        );
        console.log(
            'In deposit 3 hooks previousData.data.Amount==> ',
            previousData.data.Amount,
        );

        const PremiumAmountAdjusted =
            paidPremiumCount * previousData.modelInstance.Amount;
        console.log(
            'In deposit 3 hooks PremiumAmountAdjusted==> ',
            PremiumAmountAdjusted,
        );
        console.log(
            'In deposit 3 hooks previousData.modelInstance.CurrentBalanceCr==> ',
            previousData.modelInstance.CurrentBalanceCr,
        );
        // const accountCurrentBalanceCr =
        //     previousData.modelInstance.CurrentBalanceCr +
        //     previousData.data.Amount;
        // const remainingAmountForPremiums =
        //     previousData.modelInstance.CurrentBalanceCr +
        //     0 - //previous software function default pass 0
        //     (PremiumAmountAdjusted + totalInterestPaid);
        const remainingAmountForPremiums = (
            previousData.modelInstance.CurrentBalanceCr +
            0 -
            (PremiumAmountAdjusted + totalInterestPaid)
        ).toFixed(2); // returns string "500.00"
        console.log(
            'In deposit 3 hooks remainingAmountForPremiums==> ',
            remainingAmountForPremiums,
        );
        // console.log(
        //     'previousData.modelInstance.Amount===>',
        //     previousData.data.Amount,
        // );
        // const premiumsSubmittedInThisAmount = Math.floor(
        //     remainingAmountForPremiums / previousData.modelInstance.Amount,
        // );
        const remainingAmount = Number(remainingAmountForPremiums);
        const premiumAmount = Number(previousData.modelInstance.Amount);

        const premiumsSubmittedInThisAmount = Math.floor(
            remainingAmount / premiumAmount,
        );
        console.log(
            'In deposit 3 hooks premiumsSubmittedInThisAmount==> ',
            premiumsSubmittedInThisAmount,
        );

        const premiumsToAdjust = await this.premiumModel.findAll({
            where: {
                account_id: previousData.modelInstance.id,
                PaidOn: null,
            },
            limit: premiumsSubmittedInThisAmount,
            transaction,
        });
        // throw new Error('test');
        for (const emi of premiumsToAdjust) {
            console.log('In EMI loop ==> ', emi.id);
            // emi.PaidOn = previousData.user.workingDate.getDate();
            emi.PaidOn = previousData.user.workingDate.toString(
                false,
            ) as unknown as any;
            await emi.save({
                transaction,
            });
            await this.accountService.reAdjustPaidValue(
                asOnDate,
                previousData.modelInstance,
                transaction,
            );
            // const commission =
            //     await this.accountService.calculateAgentCommission(
            //         previousData.modelInstance,
            //         transaction,
            //     );
            // throw new Error('Test');
            // give all commission in transaction according to number of premium adjust
            if (previousData.modelInstance.agent_id) {
                await this.agentCadreService.distributeCommission(
                    previousData.modelInstance,
                    previousData.user,
                    previousData.modelInstance.agent_id,
                    await this.accountService.calculateAgentCommission(
                        previousData.modelInstance,
                        transaction,
                    ),
                    transaction,
                    previousData.data.transaction_uuid,
                );

                // give all collection in transaction according to number of premium adjust
                let collector = previousData.modelInstance.collector_id;
                if (!collector) collector = previousData.modelInstance.agent_id;
                await this.agentCadreService.giveCollectionCharges(
                    previousData.modelInstance,
                    previousData.user,
                    collector,
                    await this.accountService.calculateAgentCollection(
                        previousData.modelInstance,
                        transaction,
                    ),
                    transaction,
                    previousData.data.transaction_uuid,
                );
            }
        }
        return previousData;
    }
}
