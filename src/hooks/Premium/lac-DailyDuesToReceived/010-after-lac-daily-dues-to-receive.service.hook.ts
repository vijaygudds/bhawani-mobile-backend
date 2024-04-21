import { Injectable } from '@nestjs/common';
import { ILACAfter } from '../../../qnatk/src';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import Account from '../../../models/Account';
import { InjectModel } from '@nestjs/sequelize';
import Premium from '../../../models/Premium';
import { Sequelize } from 'sequelize-typescript';
import { FindOptions } from 'sequelize';
import { BhawaniQnatkService } from '../../../bhawani-qnatk.service';

@Injectable()
export class LACDailyDuesToReceiveAddSums extends BaseHook {
    constructor(
        @InjectModel(Premium) private premiumModel: typeof Premium,
        private sequelize: Sequelize,
        private qnatkService: BhawaniQnatkService,
    ) {
        super();
    }

    async execute(previousData: ILACAfter<Account>): Promise<any> {
        // console.log(
        //     'previousData after Common Hook IN Premium====> ',
        //     previousData,
        // );
        // console.log(
        //     'previousData after',
        //     previousData.rows.map((account) => account.dataValues),
        // );
        //
        // console.log(
        //     'previousData.fetchOptions.where',
        //     previousData.fetchOptions.where,
        // );

        const options: FindOptions<Premium> = {
            attributes: [
                [
                    this.sequelize.fn(
                        'SUM',
                        this.sequelize.col('Premium.Amount'),
                    ),
                    'total',
                ],
            ],
            include: [
                {
                    model: Account,
                    as: 'account',
                    attributes: [],
                    // where: { scheme_type: 'DDS' },
                },
            ],
            where: previousData.fetchOptions.where,
        };

        const sum = (await this.premiumModel.findOne(
            this.qnatkService.sanitizeOptions(options),
        )) as Premium & { total: string };

        previousData.sum = sum;
        return previousData;
    }
}
