import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import { createTransactionProcedure } from 'src/helper/procedure-creator';

@Hook(HookNames.BEFORE_TRANSACTION_BRANCH_CLOSING)
@Injectable()
export class GeneralYearlyCLosingRemoveForm60OnMemberSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempRemoveMemberForm60YearlyClosing;
            `);

        const createTableSql: string = `
            

            CREATE TABLE IF NOT EXISTS TempRemoveMemberForm60YearlyClosing (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                member_id INT,
                member_no INT,
                member_name VARCHAR(255),
                member_father_name VARCHAR(255),
                member_current_address text,
                member_permanent_address text,
                member_sm_account VARCHAR(255),
                member_phone_no_1 VARCHAR(255),
                member_phone_no_2 VARCHAR(255),
                member_phone_no_3 VARCHAR(255),
                member_pan_no VARCHAR(255),
                member_form60 TINYINT,
                member_form60_date VARCHAR(20),
                member_active_status TINYINT,
                member_purpose VARCHAR(20),
                new_form60_status TINYINT,
                new_form60_date VARCHAR(20),
                
                PRIMARY KEY (id)
            )${engine};`;

        await this.sequelize.query(createTableSql);

        return previousData;
    }
}
