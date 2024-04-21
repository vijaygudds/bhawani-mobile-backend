import { Injectable } from '@nestjs/common';
// import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { FindOptions } from 'sequelize';
import { ILACAfter } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Account from 'src/models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { BhawaniQnatkService } from '../../../../bhawani-qnatk.service';

@Injectable()
export class LACDailyDuesToGiveAddSums extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        private sequelize: Sequelize,
        private qnatkService: BhawaniQnatkService,
    ) {
        super();
    }

    async execute(previousData: ILACAfter<Account>): Promise<any> {
        // console.log(
        //     'previousData after Common Hook IN Accounts  ====> ',
        //     previousData.rows,
        // );
        // console.log(
        //     'previousData after',
        //     previousData.rows.map((account) => account.dataValues),
        // );

        // console.log(
        //     'previousData.fetchOptions.where',
        //     previousData.fetchOptions.where,
        // );

        let sumField: string;

        // Check if scheme_type is 'FixedAndMis'
        if (previousData.fetchOptions.where['scheme_type'] === 'FixedAndMis') {
            // Apply conditional sum for 'FixedAndMis'
            sumField = `
                SUM(
                    CurrentBalanceCr - CurrentBalanceDr +
                    CASE 
                        WHEN scheme_sub_type != 'MIS' THEN CurrentInterest
                        ELSE 0
                    END
                )`;
        } else {
            // Default sum for other scheme_types
            sumField =
                'SUM(CurrentBalanceCr + CurrentInterest - CurrentBalanceDr)';
        }

        const options: FindOptions<Account> = {
            attributes: [[this.sequelize.literal(sumField), 'total']],
            where: previousData.fetchOptions.where,
        };

        const sum = (await this.accountModel.findOne(
            this.qnatkService.sanitizeOptions(options),
        )) as Account & { total: string };

        previousData.sum = sum;
        return previousData;
    }
}
