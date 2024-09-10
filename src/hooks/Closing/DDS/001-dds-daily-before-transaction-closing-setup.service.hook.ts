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
export class DDSDailyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';

        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempDDSDailyClosing;
            DROP TABLE IF EXISTS TEMP_DDS_PREMIUMS;
            DROP TABLE IF EXISTS TEMP_LOG;
            `);

        const tempPremiumsTableSql: string = `
                CREATE TABLE TEMP_DDS_PREMIUMS ( 
                    id INT AUTO_INCREMENT NOT NULL,
                    premium_id INT NULL,
                    account_id INT NULL,
                    AccountNumber VARCHAR(255) NULL,
                    Amount VARCHAR(45) NULL,
                    Paid INT NULL,
                    Skipped TINYINT NULL,
                    created_at DATETIME NULL,
                    updated_at DATETIME NULL,
                    PaidOn DATETIME NULL,
                    EffectivePaidDate DATETIME NULL,
                    AgentCommissionSend TINYINT NULL,
                    AgentCommissionPercentage DOUBLE NULL,
                    AgentCollectionChargesPercentage DECIMAL(10,2) NULL,
                    DueDate DATETIME NULL,
                    PaneltyCharged DECIMAL(10,2) NULL,
                    PaneltyPosted DECIMAL(10,2) NULL,
                    AgentCollectionChargesSend TINYINT NULL DEFAULT 0 ,
                    on_date VARCHAR(20),
                    PRIMARY KEY (id)
                ) ${engine};
                
                CREATE INDEX fk_temp_premiums_accounts1 
                    ON TEMP_DDS_PREMIUMS (
                      account_id ASC
                    );
                
                CREATE INDEX fk_temp_premiums_on_date
                    ON TEMP_DDS_PREMIUMS (
                      on_date ASC
                    );
                `;

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempDDSDailyClosing (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                interest_transaction_type_id INT,
                revert_transaction_type_id INT,
                branch_id INT,
                branch_code VARCHAR(10),
                
                cr_account_id INT,
                cr_AccountNumber VARCHAR(255),
                cr_created_at VARCHAR(255),
                cr_scheme_id INT,
                cr_scheme_name VARCHAR(255),
                cr_scheme_type VARCHAR(255),
                cr_scheme_sub_type VARCHAR(255),
                cr_balance_sheet_id INT,
                
                dr_account_id INT,
                dr_AccountNumber VARCHAR(255),
                dr_scheme_id INT,
                dr_scheme_name VARCHAR(255),
                dr_scheme_type VARCHAR(255),
                dr_scheme_sub_type VARCHAR(255),
                dr_balance_sheet_id INT,
                
                total_paid_premiums_amount DECIMAL(10,2),
                interest_due DECIMAL(10,3),
                premium_mode VARCHAR(10),
                matured_status BOOLEAN,
                previously_paid_interest DECIMAL(10,3)  DEFAULT 0,
                Amount DECIMAL(10,2),
                maturity_date VARCHAR(20),
                total_premiums_count INT,
                MaxPaid INT,
                applicable_percentage DECIMAL(10,2),
                DDSAccountAmountDeposit DECIMAL(20,3),
                months_to_check INT,
                years_completed INT,
                uncompleted_months INT,
                product DECIMAL(20,3),
                interest DECIMAL(20,3),
                xLoop INT,
                int_duration INT,
                i INT,
                is_negative TINYINT,
                positive_narration VARCHAR(255),
                negative_narration VARCHAR(255),
                PRIMARY KEY (id)
            ) ${engine};`;

        const createdProcedurePositive: string = createTransactionProcedure(
            'ProcessDDSInterestTransactionsPositive',
            {
                readFromTable: 'TempDDSDailyClosing',
                additionalConditions: 'is_negative = 0 AND interest_due > 0',
                transaction: {
                    creditSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'cr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField:
                                            'interest_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'interest_due',
                                        type: 'DECIMAL(10,3)',
                                    },
                                    {
                                        transactionRowField: 'created_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'updated_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'branch_id',
                                        tableField: 'branch_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'Narration',
                                        tableField: 'positive_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'cr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'accounts_in_side',
                                        value: 1,
                                    },
                                    {
                                        transactionRowField: 'side',
                                        value: '"CR"',
                                    },
                                    {
                                        transactionRowField: 'scheme_id',
                                        tableField: 'cr_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'cr_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'cr_scheme_name',
                                        type: 'VARCHAR(255)',
                                    },
                                ],
                            },
                        ],
                        isStatic: false,
                    },
                    debitSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'dr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField:
                                            'interest_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'interest_due',
                                        type: 'DECIMAL(10,3)',
                                    },
                                    {
                                        transactionRowField: 'created_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'updated_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'branch_id',
                                        tableField: 'branch_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'Narration',
                                        tableField: 'positive_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'cr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'accounts_in_side',
                                        value: 1,
                                    },
                                    {
                                        transactionRowField: 'side',
                                        value: '"DR"',
                                    },
                                    {
                                        transactionRowField: 'scheme_id',
                                        tableField: 'dr_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'dr_balance_sheet_id',
                                        type: 'INT',
                                    },
                                ],
                            },
                        ],
                        isStatic: false,
                    },
                    singleTransaction: false,
                    fieldMapping: [
                        {
                            transactionField: 'transaction_type_id',
                            tableField: 'interest_transaction_type_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'staff_id',
                            value: previousData.user.id,
                        },
                        {
                            transactionField: 'reference_id',
                            tableField: 'cr_account_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'branch_id',
                            tableField: 'branch_id',
                        },
                        // {
                        //     transactionField: 'narration',
                        //     value: '"Interest posting in DDS Account"',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'positive_narration',
                            type: 'VARCHAR(255)',
                        },
                        {
                            transactionField: 'created_at',
                            tableField: 'on_date',
                            type: 'VARCHAR(20)',
                        },
                        {
                            transactionField: 'updated_at',
                            tableField: 'on_date',
                            type: 'VARCHAR(20)',
                        },
                    ],
                },
            },
        );
        const createdProcedureNegative: string = createTransactionProcedure(
            'ProcessDDSInterestTransactionsNegative',
            {
                readFromTable: 'TempDDSDailyClosing',
                additionalConditions: 'is_negative = 1 AND interest_due > 0',
                transaction: {
                    debitSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'cr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField:
                                            'revert_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'interest_due',
                                        type: 'DECIMAL(10,2)',
                                    },
                                    {
                                        transactionRowField: 'created_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'updated_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'branch_id',
                                        tableField: 'branch_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'Narration',
                                        tableField: 'negative_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'cr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'accounts_in_side',
                                        value: 1,
                                    },
                                    {
                                        transactionRowField: 'side',
                                        value: '"DR"',
                                    },
                                    {
                                        transactionRowField: 'scheme_id',
                                        tableField: 'cr_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'cr_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'cr_scheme_name',
                                        type: 'VARCHAR(255)',
                                    },
                                ],
                            },
                        ],
                        isStatic: false,
                    },
                    creditSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'dr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField:
                                            'revert_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'interest_due',
                                        type: 'DECIMAL(10,2)',
                                    },
                                    {
                                        transactionRowField: 'created_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'updated_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    {
                                        transactionRowField: 'branch_id',
                                        tableField: 'branch_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'Narration',
                                        tableField: 'negative_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'cr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'accounts_in_side',
                                        value: 1,
                                    },
                                    {
                                        transactionRowField: 'side',
                                        value: '"CR"',
                                    },
                                    {
                                        transactionRowField: 'scheme_id',
                                        tableField: 'dr_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'dr_balance_sheet_id',
                                        type: 'INT',
                                    },
                                ],
                            },
                        ],
                        isStatic: false,
                    },
                    singleTransaction: false,
                    fieldMapping: [
                        {
                            transactionField: 'transaction_type_id',
                            tableField: 'revert_transaction_type_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'staff_id',
                            value: previousData.user.id,
                        },
                        {
                            transactionField: 'reference_id',
                            tableField: 'cr_account_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'branch_id',
                            tableField: 'branch_id',
                        },
                        // {
                        //     transactionField: 'narration',
                        //     value: '"Excess Interest Revert From Account : cr_AccountNumber "',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'negative_narration',
                            type: 'VARCHAR(255)',
                        },
                        {
                            transactionField: 'created_at',
                            tableField: 'on_date',
                            type: 'VARCHAR(20)',
                        },
                        {
                            transactionField: 'updated_at',
                            tableField: 'on_date',
                            type: 'VARCHAR(20)',
                        },
                    ],
                },
            },
        );

        await this.sequelize.query(tempPremiumsTableSql);
        await this.sequelize.query(createTableSql);
        await this.sequelize.query(createdProcedurePositive);
        await this.sequelize.query(createdProcedureNegative);

        const tempLogsTableSql: string = `
            CREATE TABLE TEMP_LOG (
                id INT AUTO_INCREMENT NOT NULL,
                on_date VARCHAR(20),
                msg TEXT,
                PRIMARY KEY (id)
            ) ${engine};
        `;

        await this.sequelize.query(tempLogsTableSql);

        const revertAccessProcedureSql: string = `
            DROP PROCEDURE IF EXISTS CalculateRevertDDSAmount;

            CREATE PROCEDURE CalculateRevertDDSAmount(IN onDate VARCHAR(20))
            BEGIN
                -- Declare variables at the beginning
                DECLARE v_finished INT DEFAULT 0;
                DECLARE v_cr_account_id INT;
                DECLARE v_premium_mode VARCHAR(10);
                DECLARE v_applicable_percentage DECIMAL(10,2);
                DECLARE v_int_duration INT;
                DECLARE v_i INT;
                DECLARE v_loop INT;
                DECLARE v_product DECIMAL(10,2);
                DECLARE v_product_inc DECIMAL(10,2);
                DECLARE v_interest DECIMAL(10,2);
                DECLARE v_cr_sum DECIMAL(10,2);
                DECLARE v_difference DECIMAL(10,2);
                DECLARE v_revert_amount DECIMAL(10,2);
                DECLARE v_limit INT;
                DECLARE v_limit2 INT;
                DECLARE v_total_premiums_count INT;
                DECLARE v_MaxPaid INT;
                DECLARE v_count INT;
            
                -- Declare the cursor
                DECLARE crCursor CURSOR FOR
                    -- EXP:: Loop through table, years+1 times (if have more months above)
                    SELECT cr_account_id, premium_mode, applicable_percentage, int_duration, i, xLoop, DDSAccountAmountDeposit, interest, product, total_premiums_count, MaxPaid
                    FROM TempDDSDailyClosing
                    WHERE i <= xLoop AND on_date = onDate;
                
                -- Handler for no more rows
                DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_finished = 1;
            
                -- Outer loop to check if processing is needed
                REPEAT
                    OPEN crCursor;
            
                    fetch_loop: LOOP
                        FETCH crCursor INTO v_cr_account_id, v_premium_mode, v_applicable_percentage, v_int_duration, v_i, v_loop, v_cr_sum, v_interest, v_product, v_total_premiums_count, v_MaxPaid;
                        
                        IF v_finished THEN
                            LEAVE fetch_loop;
                        END IF;
                        
                        -- debug current account picked up
                        -- INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Account ID: ', v_cr_account_id, ' Total Premiums Count: ', v_total_premiums_count, ' i: ', v_i, ' xLoop: ', v_loop, ' on_date: ', onDate));
                        -- Reset or calculate variables as needed for the current row
                        -- EXP:: limit picks up the next set of records to process, whole year and then the remaining months in each loop
                        SET v_limit = v_int_duration * (v_i - 1);
                        SET v_limit2 = v_int_duration;
                        
                        -- EXP:: Calculate the product increment for the current account (Product increment is the sum of all premiums paid in the current year, whole year or remaining months)

                       SELECT IFNULL(SUM((Paid * Amount) + v_interest), 0) INTO v_product_inc
                        FROM (
                            SELECT Paid, Amount
                            FROM TEMP_DDS_PREMIUMS  
                            WHERE account_id = v_cr_account_id AND Paid >= 1 AND on_date = onDate
                            ORDER BY id ASC
                            LIMIT v_limit, v_limit2
                        ) AS sub_premiums;
                        
                        INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Account ID : ', v_cr_account_id, ' v_product: ', v_product,' v_interest: ', v_interest, ' v_product_inc: ', v_product_inc, ' v_applicable_percentage: ', v_applicable_percentage, ' on_date: ', onDate, 'v_limit: ', v_limit, 'v_limit2: ', v_limit2));
                        
                        -- debug
                        -- INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Product Increment: ', v_product_inc));
                        -- INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Product Duration: ', v_int_duration));
                        
                        -- EXP:: Calculate the product for the current account (Product is the sum of all premiums paid till now)
                        SET v_interest = (v_product + v_product_inc) * v_applicable_percentage / (v_int_duration * 100);
                        
                        UPDATE TempDDSDailyClosing
                        SET i = v_i + 1, product = product + v_product_inc, interest = v_interest
                        WHERE cr_account_id = v_cr_account_id AND on_date = onDate;
            
                    END LOOP fetch_loop;
                    
                    CLOSE crCursor;
                    
                    -- After processing all records once, check if another pass is necessary
                    SELECT COUNT(*) INTO v_count
                    FROM TempDDSDailyClosing
                    WHERE  i <= xLoop AND on_date = onDate;
                    
                    IF v_count > 0 THEN
                        SET v_finished = 0;
                    ELSE
                        SET v_finished = 1;
                    END IF;
            
                UNTIL v_finished END REPEAT;
            END;
        `;

        await this.sequelize.query(revertAccessProcedureSql);

        return previousData;
    }
}
