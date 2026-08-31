import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
// import { createTransactionProcedure } from 'src/helper/procedure-creator';

@Hook(HookNames.BEFORE_TRANSACTION_BRANCH_CLOSING)
@Injectable()
export class GeneralYearlyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempMemorandumTransactionTable;
            DROP TABLE IF EXISTS TempMemorandumTransactionRowTable;
            `);

        const createTableSql: string = `

        CREATE TABLE IF NOT EXISTS TempMemorandumTransactionTable (
            id INT NOT NULL AUTO_INCREMENT,
            staff_id INT,
            branch_id INT,
            name VARCHAR(255),
            memorandum_type VARCHAR(255),
            narration VARCHAR(255),
            created_at VARCHAR(20),
            transaction_json LONGTEXT,

            PRIMARY KEY (id)
        )${engine};
        
        CREATE TABLE IF NOT EXISTS TempMemorandumTransactionRowTable (
            id INT NOT NULL AUTO_INCREMENT,
            memorandum_transaction_id INT,
            account_id INT,
            tax DECIMAL(20,3),
            tax_amount DECIMAL(20,3),
            tax_percentage VARCHAR(255),
            tax_narration VARCHAR(255),
            amountDr DECIMAL(20,3),
            amountCr DECIMAL(20,3),
            created_at VARCHAR(20),
            tax_excluded_amount DECIMAL(20,3),

            PRIMARY KEY (id)
        )${engine};`;

        await this.sequelize.query(createTableSql);

        return previousData;
    }
}
