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
export class MISDailyCLosingCreateTempTable extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempMISAccountsDailyClosing;
            `);

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempMISAccountsDailyClosing (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                int_transaction_type_id INT,
                sb_transaction_type_id INT,
                branch_id INT,
                branch_code VARCHAR(10),
                
                mis_account_id INT,
                mis_AccountNumber VARCHAR(255),
                mis_created_at VARCHAR(255),
                mis_scheme_id INT,
                mis_scheme_name VARCHAR(255),
                mis_scheme_type VARCHAR(255),
                mis_scheme_sub_type VARCHAR(255),
                mis_balance_sheet_id INT,
                mis_interest_posting_mode VARCHAR(255),


                int_dr_account_id INT,
                int_dr_AccountNumber VARCHAR(255),
                int_dr_scheme_id INT,
                int_dr_scheme_name VARCHAR(255),
                int_dr_scheme_type VARCHAR(255),
                int_dr_scheme_sub_type VARCHAR(255),
                int_dr_balance_sheet_id INT,
                
                sb_cr_account_id INT,
                sb_cr_account_AccountNumber VARCHAR(255),
                sb_cr_scheme_id INT,
                sb_cr_scheme_name VARCHAR(255),
                sb_cr_scheme_type VARCHAR(255),
                sb_cr_scheme_sub_type VARCHAR(255),
                sb_cr_balance_sheet_id INT,
                sb_cr_branch_id INT,
                sb_branch_code VARCHAR(255),
                
                is_branchAndDivision TINYINT,
                -- MIS BND fields
                mis_bnd_account_id INT,
                mis_bnd_AccountNumber VARCHAR(255),
                mis_bnd_scheme_id INT,
                mis_bnd_scheme_name VARCHAR(255),
                mis_bnd_scheme_type VARCHAR(255),
                mis_bnd_scheme_sub_type VARCHAR(255),
                mis_bnd_balance_sheet_id INT,
                mis_bnd_branch_id INT,

                -- SB BND fields  
                sb_bnd_account_id INT,
                sb_bnd_AccountNumber VARCHAR(255),
                sb_bnd_scheme_id INT,
                sb_bnd_scheme_name VARCHAR(255),
                sb_bnd_scheme_type VARCHAR(255),
                sb_bnd_scheme_sub_type VARCHAR(255),
                sb_bnd_balance_sheet_id INT,
                sb_bnd_branch_id INT,

                CurrentInterest DECIMAL(20,3),
                firstInterestPost DECIMAL(20,3),
                currentCalculateInterest DECIMAL(20,3),
                PostInterest DECIMAL(20,3),
                LastCurrentInterestUpdatedAt DATETIME,
                MaturedStatus TINYINT, 
                maturity_date VARCHAR(10),
                intrest_to_account_id INT,
                Amount DECIMAL(20,3),
                Interest DECIMAL(10,2),
                interest_days INT,
                current_month INT,
                current_day INT,
                is_maturing TINYINT,
                int_posting_narration VARCHAR(255),
                sb_deposit_narration VARCHAR(255),
                PRIMARY KEY (id)
            ) ${engine};`;

        await this.sequelize.query(createTableSql);

        return previousData;
    }
}
