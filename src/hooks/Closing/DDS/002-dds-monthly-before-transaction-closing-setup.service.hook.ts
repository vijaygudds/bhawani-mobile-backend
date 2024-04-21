import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';

@Hook(HookNames.BEFORE_TRANSACTION_BRANCH_CLOSING)
@Injectable()
export class DDSMonthlyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempDDSMonthlyClosing;
            `);

        // const createTableSql: string = `
        //     CREATE TABLE IF NOT EXISTS TempDDSMonthlyClosing (
        //         id INT NOT NULL AUTO_INCREMENT,
        //         account_id INT,
        //         AccountNumber VARCHAR(255),
        //         DueDate DATE,
        //         PaidOn DATE,
        //         Paid BOOLEAN,
        //         Amount DECIMAL(10, 2),
        //         premium_id INT,
        //         branch_id INT,
        //         PremiumMode VARCHAR(50),
        //         account_type VARCHAR(50),
        //         on_date DATE,
        //         PRIMARY KEY (id)
        //     );
        //     `;
        //
        // await this.sequelize.query(createTableSql);

        return previousData;
    }
}
