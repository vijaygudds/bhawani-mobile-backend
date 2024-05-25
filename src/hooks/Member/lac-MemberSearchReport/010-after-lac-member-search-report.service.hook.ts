import { Injectable } from '@nestjs/common';
// import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { FindOptions } from 'sequelize';
import { ILACAfter } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniQnatkService } from 'src/bhawani-qnatk.service';
import { Op } from 'sequelize';
import { Transaction } from 'sequelize';

@Injectable()
export class LACMemberSearchReport extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        private sequelize: Sequelize,
        private qnatkService: BhawaniQnatkService,
    ) {
        super();
    }

    async execute(
        previousData: ILACAfter<Account>,
        transaction: Transaction,
    ): Promise<any> {
        const membersData = previousData.rows;
        throw new Error('csdskljsfld');
        // let activeLoan = 0;
        // let activeDeposit = 0;
        for (const member of membersData) {
            console.log(member.id, member.dataValues.name);
            const activeLoan = await this.accountModel.findAll({
                where: {
                    member_id: member.id,
                    ActiveStatus: true,
                    scheme_type: 'Loan',
                },
                transaction,
            });
            console.log('activeLoan', activeLoan);
            const activeDeposit = await this.accountModel.findAll({
                where: {
                    member_id: member.id,
                    ActiveStatus: true,
                    scheme_type: {
                        [Op.ne]: 'Loan',
                    },
                },
                transaction,
            });
            let loanCurrentBalanceCr: number = 0;
            let loanCurrentBalanceDr: number = 0;
            let loanOpeningBalanceCr: number = 0;
            let loanOpeningBalanceDr: number = 0;

            for (const loan of activeLoan) {
                loanCurrentBalanceCr += Number(loan.CurrentBalanceCr);
                loanCurrentBalanceDr += Number(loan.CurrentBalanceDr);
                loanOpeningBalanceCr += Number(loan.OpeningBalanceCr);
                loanOpeningBalanceDr += Number(loan.OpeningBalanceDr);
            }

            const loanBalance =
                loanCurrentBalanceCr +
                loanOpeningBalanceCr -
                (loanCurrentBalanceDr + loanOpeningBalanceDr);
            let depositCurrentBalanceCr: number = 0;
            let depositCurrentBalanceDr: number = 0;
            let depositOpeningBalanceCr: number = 0;
            let depositOpeningBalanceDr: number = 0;

            for (const deposit of activeDeposit) {
                depositCurrentBalanceCr += Number(deposit.CurrentBalanceCr);
                depositCurrentBalanceDr += Number(deposit.CurrentBalanceDr);
                depositOpeningBalanceCr += Number(deposit.OpeningBalanceCr);
                depositOpeningBalanceDr += Number(deposit.OpeningBalanceDr);
            }

            const depositBalance =
                depositCurrentBalanceCr +
                depositOpeningBalanceCr -
                (depositCurrentBalanceDr + depositOpeningBalanceDr);
            // console.log('activeDeposit', activeDeposit);
            // Attach the counts to the member's data
            member.dataValues.loanBalance = parseFloat(loanBalance.toFixed(2));
            member.dataValues.depositBalance = parseFloat(
                depositBalance.toFixed(2),
            );
            member.dataValues.activeLoanAccount = activeLoan.length;
            member.dataValues.activeDepositAccount = activeDeposit.length;
        }

        // previousData.activeLoanAccount = activeLoan;
        // previousData.activeDepositAccount = activeDeposit;
        // console.log('previousData', previousData);
        // console.log('previousData', previousData.activeLoan);
        return previousData;
    }
}
