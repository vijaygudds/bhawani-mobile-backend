import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction, QueryTypes } from 'sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { LegalCase } from 'src/models/Legal/LegalCase';
import { Sequelize } from 'sequelize-typescript';
import { LegalAccountInfo } from 'src/models/Legal/LegalAccountInfo';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
// import { Sequelize, QueryTypes } from 'sequelize'; // Import QueryTypes from sequelize

@Injectable()
export class LegalAccountInfoCreatePage extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        @InjectModel(LegalAccountInfo)
        private infoModel: typeof LegalAccountInfo,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Legal Case', previousData.data);
        // throw new Error('cjlkfdsl');
        const info = await this.infoModel.findOne({
            where: {
                account_id: previousData.data.account_id,
            },
            transaction,
        });

        if (info) {
            console.log('associate', info);
            throw new ValidationException({
                account_id: ['this account already exists'],
            });
        }

        return previousData;
    }
}
