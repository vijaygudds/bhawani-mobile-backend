import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';

@Hook(HookNames.BEFORE_TRANSACTION_BRANCH_CLOSING)
@Injectable()
export class FDDailyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        return previousData;
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';

        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempTransactionTable;
            DROP TABLE IF EXISTS TempTransactionRowTable;
            `);

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempTransactionTable (
                id INT AUTO_INCREMENT NOT NULL,
                transaction_type_id INT NULL,
                staff_id INT NULL,
                reference_id INT NULL,
                branch_id INT NULL,
                voucher_no_original INT NULL,
                voucher_no DECIMAL(11,3) NULL,
                Narration TEXT NULL,
                created_at DATETIME NULL,
                updated_at DATETIME NULL,
                invoice_no INT NULL,
                is_sale_invoice TINYINT NULL DEFAULT 0 ,
                is_invoice_cancel TINYINT NULL DEFAULT 0 ,
                transaction_reference VARCHAR(255) NULL,
                transaction_reference_type VARCHAR(255) NULL,
                transaction_json LONGTEXT,
                PRIMARY KEY (id)
                ) ${engine};
                
                CREATE TABLE IF NOT EXISTS TempTransactionRowTable (
                    id INT AUTO_INCREMENT NOT NULL,
                    account_id INT NULL,
                    transaction_type_id INT NOT NULL,
                    staff_id INT NOT NULL,
                    voucher_no BIGINT NULL,
                    Narration TEXT NULL,
                    amountDr DOUBLE NOT NULL DEFAULT 0.000 ,
                    amountCr DOUBLE NOT NULL DEFAULT 0.000 ,
                    created_at DATETIME NULL,
                    updated_at DATETIME NULL,
                    branch_id INT NOT NULL,
                    reference_account_id INT NULL,
                    display_voucher_no BIGINT NULL DEFAULT 0 ,
                    side VARCHAR(2) NOT NULL DEFAULT '--' ,
                    accounts_in_side INT NOT NULL,
                    transaction_id INT NULL,
                    scheme_id INT NOT NULL,
                    balance_sheet_id INT NOT NULL,
                    scheme_name VARCHAR(255) NULL,
                    scheme_type VARCHAR(255) NULL,
                    scheme_sub_type VARCHAR(255) NULL,
                    transaction_reference_type VARCHAR(255) NULL,
                    transaction_reference VARCHAR(255) NULL,
                    PRIMARY KEY (id)
                    ) ${engine};
                    `;

        await this.sequelize.query(createTableSql);

        return previousData;
    }
}
