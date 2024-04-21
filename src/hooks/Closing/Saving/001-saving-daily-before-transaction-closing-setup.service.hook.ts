import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import { createTransactionProcedure } from '../../../helper/procedure-creator';

@Hook(HookNames.BEFORE_TRANSACTION_BRANCH_CLOSING)
@Injectable()
export class SavingHalfYearlyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        // return previousData;
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempSBCAAccountsDailyClosing;
           -- DROP TABLE IF EXISTS TEMP_LOG;
            `);

        const createTableSql: string = `
            

            CREATE TABLE IF NOT EXISTS TempSBCAAccountsDailyClosing (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                branch_id INT,
                branch_code VARCHAR(10),
                transaction_int_post_type_id INT,

                sb_account_id INT,
                sb_AccountNumber VARCHAR(255),
                sb_created_at VARCHAR(20),
                sb_LockingStatus BOOLEAN,
                sb_scheme_id INT,
                sb_scheme_name VARCHAR(255),
                sb_scheme_type VARCHAR(255),
                sb_scheme_sub_type VARCHAR(255),
                sb_balance_sheet_id INT,
                
                OpeningBalanceCr DECIMAL(20,3),
                CurrentBalanceCr DECIMAL(20,3),
                OpeningBalanceDr DECIMAL(20,3),
                CurrentBalanceDr DECIMAL(20,3),
                balance DECIMAL(20,3),
                last_transaction_date VARCHAR(20),
                days_diff INT,
                PRIMARY KEY (id)
            )${engine};`;

        // const createdProcedure: string = createTransactionProcedure(
        //     'ApplyMarkDoormat',
        //     {

        //     },
        // );

        await this.sequelize.query(createTableSql);
        // await this.sequelize.query(createdProcedure);

        return previousData;
    }
}
