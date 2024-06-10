import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import { ClosingDailyDTO } from '../closing-daily-d-t.o';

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
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';

        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempFixedAccountsDailyClosing;
            `);

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempFixedAccountsDailyClosing (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                interest_provision_transaction_type_id INT,
                interest_posting_transaction_type_id INT,
                interest_excess_amount_revert_transaction_type_id INT,
                branch_id INT,
                branch_code VARCHAR(10),

                fd_account_id INT,
                fd_AccountNumber VARCHAR(255),
                fd_created_at VARCHAR(255),
                fd_scheme_id INT,
                fd_scheme_name VARCHAR(255),
                fd_scheme_type VARCHAR(255),
                fd_scheme_sub_type VARCHAR(255),
                fd_balance_sheet_id INT,
                fd_old_currentInterest DECIMAL(10,3),
                fd_previous__post_currentInterest DECIMAL(10,3),
                fd_old_currentInterestUpdatedAt VARCHAR(255),

                prov_account_id INT,
                prov_account_AccountNumber VARCHAR(255),
                prov_scheme_id INT,
                prov_scheme_name VARCHAR(255),
                prov_scheme_type VARCHAR(255),
                prov_scheme_sub_type VARCHAR(255),
                prov_balance_sheet_id INT,

                interest_account_id INT,
                interest_account_AccountNumber VARCHAR(255),
                interest_scheme_id INT,
                interest_scheme_name VARCHAR(255),
                interest_scheme_type VARCHAR(255),
                interest_scheme_sub_type VARCHAR(255),
                interest_balance_sheet_id INT,

                CurrentInterest DECIMAL(20,2),
                ProvisionInterest DECIMAL(20,2),
                InterestToPost DECIMAL(20,2),
                LastCurrentInterestUpdatedAt DATETIME,
                MaturedStatus TINYINT, 
                Amount DECIMAL(20,3),
                maturity_date VARCHAR(10),
                Interest DECIMAL(30,10),
                interest_days INT,
                fd_days INT,
                years_passed INT,
                days_over_years_passed INT,
                is_maturing TINYINT,
                actual_interest DECIMAL(20,3),
                given_interest DECIMAL(20,3),
                adjusted_interest DECIMAL(20,3),
                prov_narration VARCHAR(255),
                narration VARCHAR(255),
                PRIMARY KEY (id)
            ) ${engine};`;

        await this.sequelize.query(createTableSql);

        return previousData;
    }
}
