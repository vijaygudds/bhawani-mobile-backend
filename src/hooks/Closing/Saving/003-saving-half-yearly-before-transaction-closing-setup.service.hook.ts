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
export class SavingDailyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
                DROP TABLE IF EXISTS TempSavingAccountRunningInterests;
                DROP TABLE IF EXISTS TempSBCAAccountsHalfYearlyInterest;
                DROP TABLE IF EXISTS TempOpeningBalances;
            `);

        const OpeningBalanceTempTable = `
                CREATE TABLE IF NOT EXISTS TempOpeningBalances (
                    account_id INT PRIMARY KEY,
                    AccountNumber VARCHAR(255),
                    InterestRate DECIMAL(10,2),
                    OpeningBalance DECIMAL(10,2),
                    on_date VARCHAR(20)
                ) ${engine};
                
                CREATE INDEX fk_temp_premiums_accounts1
                    ON TempOpeningBalances (
                        account_id ASC
                    );

                CREATE INDEX fk_temp_premiums_on_date
                    ON TempOpeningBalances (
                        on_date ASC
                    );
                
                `;

        await this.sequelize.query(OpeningBalanceTempTable);

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempSavingAccountRunningInterests (
                id INT NOT NULL AUTO_INCREMENT,
                account_id INT,
                AccountNumber VARCHAR(255),
                InterestRate DECIMAL(10, 2),
                TransactionDate DATETIME,
                amountDr DECIMAL(10, 2),
                amountCr DECIMAL(10, 2),
                OpeningBalance DECIMAL(10, 2),
                RunningBalance DECIMAL(10, 2),
                DailyInterest DECIMAL(10, 2),
                DaysHold INT,
                on_date VARCHAR(20),
                PRIMARY KEY (id)    
            )${engine};
            CREATE INDEX fk_temp_premiums_accounts1 
                    ON TempSavingAccountRunningInterests (
                      account_id ASC
                    );
                
            CREATE INDEX fk_temp_premiums_on_date
                ON TempSavingAccountRunningInterests (
                    on_date ASC
                );
            CREATE TABLE IF NOT EXISTS TempSBCAAccountsHalfYearlyInterest (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                transaction_type_id INT,
                branch_id INT,
                branch_code VARCHAR(10),
                
                cr_account_id INT,
                cr_AccountNumber VARCHAR(255),
                cr_scheme_id INT,
                cr_scheme_name VARCHAR(255),
                cr_scheme_type VARCHAR(255),
                cr_scheme_sub_type VARCHAR(255),
                cr_balance_sheet_id INT,
                
                dr_account_id INT,
                dr_account_AccountNumber VARCHAR(255),
                dr_scheme_id INT,
                dr_scheme_name VARCHAR(255),
                dr_scheme_type VARCHAR(255),
                dr_scheme_sub_type VARCHAR(255),
                dr_balance_sheet_id INT,
                
                TotalInterest DECIMAL(20,3),
                PRIMARY KEY (id)
            )${engine};
            CREATE INDEX fk_temp_premiums_accounts1 
                    ON TempSBCAAccountsHalfYearlyInterest (
                        cr_account_id ASC
                    );
                
            CREATE INDEX fk_temp_premiums_on_date
                ON TempSBCAAccountsHalfYearlyInterest (
                    on_date ASC
                );
            `;

        // const createdProcedure: string = createTransactionProcedure(
        //     'GiveSavingInterest',
        //     {
        //         readFromTable: 'TempSBCAAccountsHalfYearlyInterest',
        //         transaction: {
        //             creditSide: {
        //                 transactionRows: [
        //                     {
        //                         fieldsMapping: [
        //                             {
        //                                 transactionRowField: 'account_id',
        //                                 tableField: 'cr_account_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField:
        //                                     'transaction_type_id',
        //                                 tableField: 'transaction_type_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'staff_id',
        //                                 value: previousData.user.id,
        //                             },
        //                             {
        //                                 transactionRowField: 'amountCr',
        //                                 tableField: 'interest_due',
        //                                 type: 'DECIMAL(10,2)',
        //                             },
        //                             {
        //                                 transactionRowField: 'created_at',
        //                                 tableField: 'on_date',
        //                                 type: 'VARCHAR(20)',
        //                             },
        //                             {
        //                                 transactionRowField: 'updated_at',
        //                                 tableField: 'on_date',
        //                                 type: 'VARCHAR(20)',
        //                             },
        //                             {
        //                                 transactionRowField: 'branch_id',
        //                                 tableField: 'branch_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField:
        //                                     'reference_account_id',
        //                                 tableField: 'cr_account_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'accounts_in_side',
        //                                 value: 1,
        //                             },
        //                             {
        //                                 transactionRowField: 'side',
        //                                 value: 'CR',
        //                             },
        //                             {
        //                                 transactionRowField: 'scheme_id',
        //                                 tableField: 'cr_scheme_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'balance_sheet_id',
        //                                 tableField: 'cr_balance_sheet_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'scheme_name',
        //                                 tableField: 'cr_scheme_name',
        //                                 type: 'VARCHAR(255)',
        //                             },
        //                         ],
        //                     },
        //                 ],
        //                 isStatic: false,
        //             },
        //             debitSide: {
        //                 transactionRows: [
        //                     {
        //                         fieldsMapping: [
        //                             {
        //                                 transactionRowField: 'account_id',
        //                                 tableField: 'dr_account_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField:
        //                                     'transaction_type_id',
        //                                 tableField: 'transaction_type_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'staff_id',
        //                                 value: previousData.user.id,
        //                             },
        //                             {
        //                                 transactionRowField: 'amountDr',
        //                                 tableField: 'interest_due',
        //                                 type: 'DECIMAL(10,2)',
        //                             },
        //                             {
        //                                 transactionRowField: 'created_at',
        //                                 tableField: 'on_date',
        //                                 type: 'VARCHAR(20)',
        //                             },
        //                             {
        //                                 transactionRowField: 'updated_at',
        //                                 tableField: 'on_date',
        //                                 type: 'VARCHAR(20)',
        //                             },
        //                             {
        //                                 transactionRowField: 'branch_id',
        //                                 tableField: 'branch_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField:
        //                                     'reference_account_id',
        //                                 tableField: 'cr_account_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'accounts_in_side',
        //                                 value: 1,
        //                             },
        //                             {
        //                                 transactionRowField: 'side',
        //                                 value: 'DR',
        //                             },
        //                             {
        //                                 transactionRowField: 'scheme_id',
        //                                 tableField: 'dr_scheme_id',
        //                                 type: 'INT',
        //                             },
        //                             {
        //                                 transactionRowField: 'balance_sheet_id',
        //                                 tableField: 'dr_balance_sheet_id',
        //                                 type: 'INT',
        //                             },
        //                         ],
        //                     },
        //                 ],
        //                 isStatic: false,
        //             },
        //             singleTransaction: false,
        //             fieldMapping: [
        //                 {
        //                     transactionField: 'transaction_type_id',
        //                     tableField: 'transaction_type_id',
        //                     type: 'INT',
        //                 },
        //                 {
        //                     transactionField: 'staff_id',
        //                     value: previousData.user.id,
        //                 },
        //                 {
        //                     transactionField: 'reference_id',
        //                     tableField: 'cr_account_id',
        //                     type: 'INT',
        //                 },
        //                 {
        //                     transactionField: 'branch_id',
        //                     tableField: 'branch_id',
        //                 },
        //                 {
        //                     transactionField: 'narration',
        //                     value: '"Interest posting in DDS Account"',
        //                 },
        //                 {
        //                     transactionField: 'created_at',
        //                     tableField: 'on_date',
        //                     type: 'VARCHAR(20)',
        //                 },
        //                 {
        //                     transactionField: 'updated_at',
        //                     tableField: 'on_date',
        //                     type: 'VARCHAR(20)',
        //                 },
        //             ],
        //         },
        //     },
        // );

        await this.sequelize.query(createTableSql);
        // await this.sequelize.query(createdProcedure);

        return previousData;
    }
}
