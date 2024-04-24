import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { Transaction } from 'sequelize';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../dto/user-token.dto';
import { HookNames } from 'src/dto/Hooks';
import Closing from 'src/models/Closing';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';

@Hook(HookNames.BRANCH_FD_YEARLY_CLOSING)
@Injectable()
export class YearlyFDInterestPosting extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, ClosingDailyDTO, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const onDate = previousData.data.closing_date;
        const branch_id = previousData.data.branch_id;

        const updateYearlyPostingNarration: string = `UPDATE TempFixedAccountsMonthlyClosing 
                SET int_post_narration = CONCAT('Yearly/Maturity Interest Posting to', ' ', fd_AccountNumber)
                WHERE on_date = '${onDate}';   
        `;

        console.log(
            'Executing ProcessFixedAccountInterestPostingTransactionsYearly',
        );
        await this.sequelize.query(
            `CALL ProcessFixedAccountInterestPostingTransactionsYearly('${onDate}');`,
            {
                transaction,
            },
        );

        const updateCurrentInterestInAccounts = `
            UPDATE accounts a
            JOIN TempFixedAccountsMonthlyClosing t
            ON a.id = t.fd_account_id
            SET a.CurrentInterest = 0,
                a.LastCurrentInterestUpdatedAt = '${onDate}'
            WHERE t.on_date = '${onDate}'
        `;

        await this.sequelize.query(updateCurrentInterestInAccounts, {
            transaction,
        });
        await this.sequelize.query(updateYearlyPostingNarration, {
            transaction,
        });
        return previousData;
    }
}
