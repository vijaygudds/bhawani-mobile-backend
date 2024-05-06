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
            DROP TABLE IF EXISTS TempTransactionTable;
            DROP TABLE IF EXISTS TempTransactionRowTable;
            `);

        const createTableSql: string = `

        CREATE TABLE IF NOT EXISTS TempTransactionTable (
            id INT NOT NULL AUTO_INCREMENT,
            transaction_type_id INT,
            staff_id INT,
            reference_id INT,
            branch_id INT,
            voucher_no_original INT,
            voucher_no DECIMAL(20,3),
            Narration VARCHAR(255),

            created_at VARCHAR(20),
            updated_at VARCHAR(20),
            invoice_no INT,
            is_sale_invoice TINYINT,
            is_invoice_cancel TINYINT,
            transaction_reference VARCHAR(255),
            transaction_reference_type VARCHAR(255),
            uuid VARCHAR(255),
            transaction_json LONGTEXT,

            PRIMARY KEY (id)
        )${engine};
        
        CREATE TABLE IF NOT EXISTS TempTransactionRowTable (
            id INT NOT NULL AUTO_INCREMENT,
            transaction_type_id INT,
            transaction_id INT,
            staff_id INT,
            account_id INT,
            reference_account_id INT,
            branch_id INT,
            scheme_id INT,
            balance_sheet_id INT,
            voucher_no DECIMAL(20,3),
            amountDr DECIMAL(20,3),
            amountCr DECIMAL(20,3),
            Narration VARCHAR(255),
            side VARCHAR(255),
            accounts_in_side VARCHAR(255),
            scheme_name VARCHAR(255),
            scheme_type VARCHAR(255),
            scheme_sub_type VARCHAR(255),

            created_at VARCHAR(20),
            updated_at VARCHAR(20),
            transaction_reference VARCHAR(255),
            transaction_reference_type VARCHAR(255),
            uuid VARCHAR(255),
            PRIMARY KEY (id)
        )${engine};`;

        await this.sequelize.query(createTableSql);

        return previousData;
    }
}
