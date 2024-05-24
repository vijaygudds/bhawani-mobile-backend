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
        // console.log(
        //     'previousData after Common Hook IN Accounts  ====> ',
        //     previousData.rows,
        // );
        // console.log(
        //     'previousData after',
        //     previousData.rows.map((member) => member.dataValues),
        // );
        const membersData = previousData.rows;
        // let activeLoan = 0;
        // let activeDeposit = 0;
        for (const member of membersData) {
            console.log(member.id, member.dataValues.name);
            const activeLoan = await this.accountModel.count({
                where: {
                    member_id: member.id,
                    ActiveStatus: true,
                    scheme_type: 'Loan',
                },
                transaction,
            });
            console.log('activeLoan', activeLoan);
            const activeDeposit = await this.accountModel.count({
                where: {
                    member_id: member.id,
                    ActiveStatus: true,
                    scheme_type: {
                        [Op.ne]: 'Loan',
                    },
                },
                transaction,
            });
            console.log('activeDeposit', activeDeposit);
            // Attach the counts to the member's data
            member.dataValues.activeLoanAccount = activeLoan;
            member.dataValues.activeDepositAccount = activeDeposit;
        }

        // previousData.activeLoanAccount = activeLoan;
        // previousData.activeDepositAccount = activeDeposit;
        // console.log('previousData', previousData);
        // console.log('previousData', previousData.activeLoan);
        return previousData;
    }
}
