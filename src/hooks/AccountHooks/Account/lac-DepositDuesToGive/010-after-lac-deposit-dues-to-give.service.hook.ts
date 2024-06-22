import { Injectable } from '@nestjs/common';
// import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { FindOptions, Transaction } from 'sequelize';
import { ILACAfter } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniQnatkService } from '../../../../bhawani-qnatk.service';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class LACDepositDuesToGiveAddSums extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        private sequelize: Sequelize,
        private accountService: AccountService,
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
        // const accountData = previousData.rows.map((account) => account.dataValues;
        // console.log(
        //     'previousData after',
        //     previousData.rows.map((account) => account.dataValues),
        // );

        console.log('previousData.fetchOptions.where', previousData);
        for (const account of previousData.rows) {
            account.dataValues['paidPremium'] =
                await this.accountService.getPaidPremiumsCount(
                    account,
                    (previousData.fetchOptions.where as any).maturity_date.$lte,
                    transaction,
                );
            account.dataValues['duePremium'] =
                await this.accountService.getDuePremiumsCount(
                    account,
                    (previousData.fetchOptions.where as any).maturity_date.$lte,
                );
        }
        // throw new Error('lac deposit dues to give');

        // let sumField: string;

        // Check if scheme_type is 'FixedAndMis'
        // if (previousData.fetchOptions.where['scheme_type'] === 'FixedAndMis') {
        //     // Apply conditional sum for 'FixedAndMis'
        //     sumField = `
        //         SUM(
        //             CurrentBalanceCr - CurrentBalanceDr +
        //             CASE
        //                 WHEN scheme_sub_type != 'MIS' THEN CurrentInterest
        //                 ELSE 0
        //             END
        //         )`;
        // } else {
        //     // Default sum for other scheme_types
        //     sumField =
        //         'SUM(CurrentBalanceCr + CurrentInterest - CurrentBalanceDr)';
        // }

        // const options: FindOptions<Account> = {
        //     attributes: [[this.sequelize.literal(sumField), 'total']],
        //     where: previousData.fetchOptions.where,
        // };

        // const sum = (await this.accountModel.findOne(
        //     this.qnatkService.sanitizeOptions(options),
        // )) as Account & { total: string };

        // previousData.sum = sum;
        return previousData;
    }
}
