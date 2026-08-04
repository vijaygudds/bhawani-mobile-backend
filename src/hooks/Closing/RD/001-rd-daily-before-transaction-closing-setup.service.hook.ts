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
export class RDDailyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';

        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempRDDailyClosing;
            DROP TABLE IF EXISTS TEMP_PREMIUMS;
            DROP TABLE IF EXISTS TEMP_LOG;
            `);

        const tempPremiumsTableSql: string = `
                CREATE TABLE TEMP_PREMIUMS ( 
                    id INT AUTO_INCREMENT NOT NULL,
                    premium_id INT NULL,
                    account_id INT NULL,
                    AccountNumber VARCHAR(255) NULL,
                    Amount VARCHAR(45) NULL,
                    Paid INT NULL,
                    original_paid INT NULL,
                    paid_seq INT NULL,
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
                    ON TEMP_PREMIUMS (
                      account_id ASC
                    );
                
                CREATE INDEX fk_temp_premiums_on_date
                    ON TEMP_PREMIUMS (
                      on_date ASC
                    );
                `;

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempRDDailyClosing (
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
                
                total_paid_premiums_amount DECIMAL(10,3),
                interest_due DECIMAL(10,3),
                premium_mode VARCHAR(10),
                matured_status BOOLEAN,
                previously_paid_interest DECIMAL(10,3)  DEFAULT 0,
                Amount DECIMAL(10,3),
                maturity_date VARCHAR(20),
                total_premiums_count INT,
                MaxPaid INT,
                applicable_percentage DECIMAL(10,2),
                applicable_tier_months INT DEFAULT 0,
                RDAccountAmountDeposit DECIMAL(20,3),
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
            'ProcessRDInterestPositiveTransaction',
            {
                readFromTable: 'TempRDDailyClosing',
                additionalConditions: 'is_negative = 0',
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
                                        value: "'CR'",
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
                                        tableField: 'dr_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'accounts_in_side',
                                        value: 1,
                                    },
                                    {
                                        transactionRowField: 'side',
                                        value: "'DR'",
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
                        //     value: '"Interest posting in RD Account"',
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
            'ProcessRDInterestNegativeTransaction',
            {
                readFromTable: 'TempRDDailyClosing',
                additionalConditions: 'is_negative = 1',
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
                                        value: "'DR'",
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
                                        value: "'CR'",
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

        // const revertAccessProcedureSql: string = `
        // DROP PROCEDURE IF EXISTS CalculateRevertRDAmount;

        // CREATE PROCEDURE CalculateRevertRDAmount(IN onDate VARCHAR(20))
        // BEGIN
        // -- Declare variables at the beginning
        // DECLARE v_finished INT DEFAULT 0;
        // DECLARE v_cr_account_id INT;
        // DECLARE v_premium_mode VARCHAR(10);
        // DECLARE v_applicable_percentage DECIMAL(10,2);
        // DECLARE v_int_duration INT;
        // DECLARE v_i INT;
        // DECLARE v_loop INT;
        // DECLARE v_product DECIMAL(10,2);
        // DECLARE v_product_inc DECIMAL(10,2);
        // DECLARE v_interest DECIMAL(10,2);
        // DECLARE v_cr_sum DECIMAL(10,2);
        // DECLARE v_difference DECIMAL(10,2);
        // DECLARE v_revert_amount DECIMAL(10,2);
        // DECLARE v_limit INT;
        // DECLARE v_limit2 INT;
        // DECLARE v_total_premiums_count INT;
        // DECLARE v_MaxPaid INT;
        // DECLARE v_count INT;

        // -- Declare the cursor
        // DECLARE crCursor CURSOR FOR
        // -- EXP:: Loop through table, years+1 times (if have more months above)
        // SELECT cr_account_id, premium_mode, applicable_percentage, int_duration, i, xLoop, RDAccountAmountDeposit, interest, product, total_premiums_count, MaxPaid
        // FROM TempRDDailyClosing
        // WHERE i <= xLoop AND on_date = onDate;

        // -- Handler for no more rows
        // DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_finished = 1;

        // -- Outer loop to check if processing is needed
        // REPEAT
        // OPEN crCursor;

        // fetch_loop: LOOP
        // FETCH crCursor INTO v_cr_account_id, v_premium_mode, v_applicable_percentage, v_int_duration, v_i, v_loop, v_cr_sum, v_interest, v_product, v_total_premiums_count, v_MaxPaid;

        // IF v_finished THEN
        // LEAVE fetch_loop;
        // END IF;

        // -- debug current account picked up
        // -- INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Account ID: ', v_cr_account_id, ' Total Premiums Count: ', v_total_premiums_count, ' i: ', v_i, ' xLoop: ', v_loop, ' on_date: ', onDate));
        // -- Reset or calculate variables as needed for the current row
        // -- EXP:: limit picks up the next set of records to process, whole year and then the remaining months in each loop
        // SET v_limit = v_int_duration * (v_i - 1);
        // SET v_limit2 = v_int_duration;

        // -- EXP:: Calculate the product increment for the current account (Product increment is the sum of all premiums paid in the current year, whole year or remaining months)

        // SELECT IFNULL(SUM((Paid * Amount) + v_interest), 0) INTO v_product_inc
        // FROM (
        //     SELECT Paid, Amount
        //     FROM TEMP_PREMIUMS
        //     WHERE account_id = v_cr_account_id AND Paid >= 1 AND on_date = onDate
        //     ORDER BY id ASC
        //     LIMIT v_limit, v_limit2
        // ) AS sub_premiums;

        // INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Account ID : ', v_cr_account_id, ' v_product: ', v_product,' v_interest: ', v_interest, ' v_product_inc: ', v_product_inc, ' v_applicable_percentage: ', v_applicable_percentage, ' on_date: ', onDate, 'v_limit: ', v_limit, 'v_limit2: ', v_limit2));

        // -- debug
        // -- INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Product Increment: ', v_product_inc));
        // -- INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('Product Duration: ', v_int_duration));

        // -- EXP:: Calculate the product for the current account (Product is the sum of all premiums paid till now)
        // SET v_interest = (v_product + v_product_inc) * v_applicable_percentage / (v_int_duration * 100);

        // UPDATE TempRDDailyClosing
        // SET i = v_i + 1, product = product + v_product_inc, interest = v_interest
        // WHERE cr_account_id = v_cr_account_id AND on_date = onDate;

        // END LOOP fetch_loop;

        // CLOSE crCursor;

        // -- After processing all records once, check if another pass is necessary
        // SELECT COUNT(*) INTO v_count
        // FROM TempRDDailyClosing
        // WHERE  i <= xLoop AND on_date = onDate;

        // IF v_count > 0 THEN
        // SET v_finished = 0;
        // ELSE
        // SET v_finished = 1;
        // END IF;

        // UNTIL v_finished END REPEAT;
        // END;
        // `;
        const revertAccessProcedureSql: string = `
DROP PROCEDURE IF EXISTS CalculateRevertRDAmount;

CREATE PROCEDURE CalculateRevertRDAmount(IN onDate VARCHAR(20))
BEGIN
    DECLARE v_finished INT DEFAULT 0;
    DECLARE v_cr_account_id INT;
    DECLARE v_premium_mode VARCHAR(10);
    DECLARE v_applicable_percentage DECIMAL(10,2);
    DECLARE v_int_duration INT;
    DECLARE v_i INT;
    DECLARE v_loop INT;
    DECLARE v_product DECIMAL(20,3);
    DECLARE v_product_inc DECIMAL(20,3);
    DECLARE v_interest DECIMAL(20,3);
    DECLARE v_cr_sum DECIMAL(20,3);
    DECLARE v_difference DECIMAL(20,3);
    DECLARE v_revert_amount DECIMAL(20,3);
    DECLARE v_limit INT;
    DECLARE v_limit2 INT;
    DECLARE v_total_premiums_count INT;
    DECLARE v_MaxPaid INT;
    DECLARE v_count INT;
    DECLARE v_applicable_tier_months INT;
    DECLARE v_premium_sum DECIMAL(20,3);
    DECLARE v_inner_i INT;
    DECLARE v_inner_count INT;
    DECLARE v_paid_col VARCHAR(20);

    DECLARE crCursor CURSOR FOR
        SELECT cr_account_id, premium_mode, applicable_percentage, int_duration, i, xLoop,
               RDAccountAmountDeposit, interest, product, total_premiums_count, MaxPaid,
               applicable_tier_months
        FROM TempRDDailyClosing
        WHERE i <= xLoop AND on_date = onDate
        ORDER BY cr_account_id ASC;

    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_finished = 1;

    REPEAT
        OPEN crCursor;

        fetch_loop: LOOP
            FETCH crCursor INTO v_cr_account_id, v_premium_mode, v_applicable_percentage,
                v_int_duration, v_i, v_loop, v_cr_sum, v_interest, v_product,
                v_total_premiums_count, v_MaxPaid, v_applicable_tier_months;

            IF v_finished THEN
                LEAVE fetch_loop;
            END IF;

            SET v_limit = v_int_duration * (v_i - 1);
            SET v_limit2 = v_int_duration;

            IF v_applicable_tier_months > 0 THEN
                IF v_limit >= v_applicable_tier_months THEN
                    SET v_limit2 = 0;
                ELSEIF (v_limit + v_limit2) > v_applicable_tier_months THEN
                    SET v_limit2 = v_applicable_tier_months - v_limit;
                END IF;
            END IF;

            -- FIX: complete (total_premiums_count = MaxPaid) -> Paid column
            --      incomplete -> original_paid column
            SET v_paid_col = IF(v_total_premiums_count = v_MaxPaid, 'Paid', 'original_paid');

            SET v_premium_sum = 0;
            SET v_inner_i = 0;

            SET @cnt_sql = CONCAT(
                'SELECT COUNT(*) INTO @v_inner_count FROM (SELECT id FROM TEMP_PREMIUMS ',
                'WHERE account_id = ', v_cr_account_id,
                ' AND ', v_paid_col, ' >= 1 ',
                ' AND on_date = ''', onDate, ''' ',
                'ORDER BY id ASC LIMIT ', v_limit, ', ', v_limit2, ') AS cnt'
            );
            PREPARE cnt_stmt FROM @cnt_sql;
            EXECUTE cnt_stmt;
            DEALLOCATE PREPARE cnt_stmt;
            SET v_inner_count = @v_inner_count;

            WHILE v_inner_i < v_inner_count DO
                SET @inner_offset = v_limit + v_inner_i;
                SET @inner_sql = CONCAT(
                    'SELECT ', v_paid_col, ', Amount INTO @v_row_paid, @v_row_amount ',
                    'FROM TEMP_PREMIUMS ',
                    'WHERE account_id = ', v_cr_account_id,
                    ' AND ', v_paid_col, ' >= 1 ',
                    ' AND on_date = ''', onDate, ''' ',
                    'ORDER BY id ASC ',
                    'LIMIT ', @inner_offset, ', 1'
                );
                PREPARE inner_stmt FROM @inner_sql;
                EXECUTE inner_stmt;
                DEALLOCATE PREPARE inner_stmt;

                -- RESTORE: row_paid_value * Amount, aur v_interest per-row add
                -- (ye original formula hai — bug nahi tha, maine galti se hataya tha)
                SET v_premium_sum = v_premium_sum + (@v_row_paid * @v_row_amount) + v_interest;
                SET v_inner_i = v_inner_i + 1;
            END WHILE;

            SET v_product_inc = v_premium_sum;

            INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT(
                'Account ID: ', v_cr_account_id,
                ' paid_col: ', v_paid_col,
                ' tier_months: ', v_applicable_tier_months,
                ' v_limit: ', v_limit,
                ' v_limit2: ', v_limit2,
                ' v_inner_count: ', v_inner_count,
                ' v_product_inc: ', v_product_inc,
                ' v_interest: ', v_interest,
                ' v_applicable_percentage: ', v_applicable_percentage
            ));

            SET v_interest = (v_product + v_product_inc) * v_applicable_percentage / (v_int_duration * 100);
            SET v_product = v_product + v_product_inc;

            UPDATE TempRDDailyClosing
            SET i = v_i + 1, product = v_product, interest = v_interest
            WHERE cr_account_id = v_cr_account_id AND on_date = onDate;

        END LOOP fetch_loop;

        CLOSE crCursor;

        SELECT COUNT(*) INTO v_count
        FROM TempRDDailyClosing
        WHERE i <= xLoop AND on_date = onDate;

        IF v_count > 0 THEN
            SET v_finished = 0;
        ELSE
            SET v_finished = 1;
        END IF;

    UNTIL v_finished END REPEAT;
END;
`;

        /* this function  is working on number of paid premium interest calculation */
        //         const getApplicableRateFunctionSql: string = `
        //         DROP FUNCTION IF EXISTS GetRDApplicableRate;
        //         DROP FUNCTION IF EXISTS GetRDApplicableTierMonths;

        //         CREATE FUNCTION GetRDApplicableRate(
        //     pre_mature_interests_str VARCHAR(500),
        //     p_account_id INT,
        //     p_created_at DATETIME,
        //     onDate VARCHAR(20)
        // ) RETURNS DECIMAL(10,2)
        // READS SQL DATA
        // BEGIN
        //     DECLARE result DECIMAL(10,2) DEFAULT 0;
        //     DECLARE i INT DEFAULT 1;
        //     DECLARE tier_str VARCHAR(50);
        //     DECLARE tier_months INT;
        //     DECLARE tier_rate DECIMAL(10,2);
        //     DECLARE total_tiers INT;
        //     DECLARE tier_cutoff_date DATE;
        //     DECLARE premiums_within_cutoff INT;

        //     IF pre_mature_interests_str IS NULL OR pre_mature_interests_str = '' THEN
        //         RETURN 0;
        //     END IF;

        //     SET total_tiers = 1 + LENGTH(pre_mature_interests_str)
        //                         - LENGTH(REPLACE(pre_mature_interests_str, ',', ''));

        //     WHILE i <= total_tiers DO
        //         SET tier_str = TRIM(
        //             SUBSTRING_INDEX(SUBSTRING_INDEX(pre_mature_interests_str, ',', i), ',', -1)
        //         );
        //         SET tier_months = CAST(SUBSTRING_INDEX(tier_str, ':', 1) AS UNSIGNED);
        //         SET tier_rate   = CAST(SUBSTRING_INDEX(tier_str, ':', -1) AS DECIMAL(10,2));

        //         SET tier_cutoff_date = DATE_ADD(DATE(p_created_at), INTERVAL tier_months MONTH);
        //         SET premiums_within_cutoff = 0;

        //         SELECT COUNT(*) INTO premiums_within_cutoff
        //         FROM (
        //             SELECT PaidOn
        //             FROM TEMP_PREMIUMS
        //             WHERE account_id = p_account_id
        //               AND Paid >= 1
        //               AND on_date = onDate
        //               AND DATE(PaidOn) <= tier_cutoff_date
        //             ORDER BY id ASC
        //             LIMIT tier_months
        //         ) AS sub;

        //         IF premiums_within_cutoff >= tier_months THEN
        //             SET result = tier_rate;
        //         END IF;

        //         SET i = i + 1;
        //     END WHILE;

        //     RETURN result;
        // END;

        // CREATE FUNCTION GetRDApplicableTierMonths(
        //     pre_mature_interests_str VARCHAR(500),
        //     p_account_id INT,
        //     p_created_at DATETIME,
        //     onDate VARCHAR(20)
        // ) RETURNS INT
        // READS SQL DATA
        // BEGIN
        //     DECLARE result_months INT DEFAULT 0;
        //     DECLARE i INT DEFAULT 1;
        //     DECLARE tier_str VARCHAR(50);
        //     DECLARE tier_months INT;
        //     DECLARE tier_rate DECIMAL(10,2);
        //     DECLARE total_tiers INT;
        //     DECLARE tier_cutoff_date DATE;
        //     DECLARE premiums_within_cutoff INT;

        //     IF pre_mature_interests_str IS NULL OR pre_mature_interests_str = '' THEN
        //         RETURN 0;
        //     END IF;

        //     SET total_tiers = 1 + LENGTH(pre_mature_interests_str)
        //                         - LENGTH(REPLACE(pre_mature_interests_str, ',', ''));

        //     WHILE i <= total_tiers DO
        //         SET tier_str = TRIM(
        //             SUBSTRING_INDEX(SUBSTRING_INDEX(pre_mature_interests_str, ',', i), ',', -1)
        //         );
        //         SET tier_months = CAST(SUBSTRING_INDEX(tier_str, ':', 1) AS UNSIGNED);
        //         SET tier_rate   = CAST(SUBSTRING_INDEX(tier_str, ':', -1) AS DECIMAL(10,2));

        //         SET tier_cutoff_date = DATE_ADD(DATE(p_created_at), INTERVAL tier_months MONTH);

        //         SET premiums_within_cutoff = 0;  -- ← reset

        //         SELECT COUNT(*) INTO premiums_within_cutoff
        //         FROM (
        //             SELECT PaidOn
        //             FROM TEMP_PREMIUMS
        //             WHERE account_id = p_account_id
        //               AND Paid >= 1
        //               AND on_date = onDate
        //               AND DATE(PaidOn) <= tier_cutoff_date
        //             ORDER BY id ASC
        //             LIMIT tier_months
        //         ) AS sub;

        //         IF premiums_within_cutoff >= tier_months THEN
        //             SET result_months = tier_months;
        //         END IF;

        //         SET i = i + 1;
        //     END WHILE;

        //     RETURN result_months;
        // END;
        //         `;
        const getApplicableRateFunctionSql: string = `
DROP FUNCTION IF EXISTS GetRDApplicableRate;
DROP FUNCTION IF EXISTS GetRDApplicableTierMonths;

-- PaidOn date check mat karo
-- Sirf COUNT(Paid >= 1) check karo
-- Aur months_completed check karo

CREATE FUNCTION GetRDApplicableRate(
    pre_mature_interests_str VARCHAR(500),
    p_account_id INT,
    p_created_at DATETIME,
    onDate VARCHAR(20)
) RETURNS DECIMAL(10,2)
READS SQL DATA
BEGIN
    DECLARE result DECIMAL(10,2) DEFAULT 0;
    DECLARE i INT DEFAULT 1;
    DECLARE tier_str VARCHAR(50);
    DECLARE tier_months INT;
    DECLARE tier_rate DECIMAL(10,2);
    DECLARE total_tiers INT;
    DECLARE paid_count INT;
    DECLARE months_completed INT;

    IF pre_mature_interests_str IS NULL OR pre_mature_interests_str = '' THEN
        RETURN 0;
    END IF;

    -- Total paid premiums count (date check nahi)
    SELECT COUNT(*) INTO paid_count
    FROM premiums
    WHERE account_id = p_account_id
      AND Paid >= 1
      AND PaidOn IS NOT NULL;

    -- Months completed till onDate
    SET months_completed = TIMESTAMPDIFF(MONTH, DATE(p_created_at), DATE(onDate));

    SET total_tiers = 1 + LENGTH(pre_mature_interests_str)
                        - LENGTH(REPLACE(pre_mature_interests_str, ',', ''));

    WHILE i <= total_tiers DO
        SET tier_str = TRIM(
            SUBSTRING_INDEX(SUBSTRING_INDEX(pre_mature_interests_str, ',', i), ',', -1)
        );
        SET tier_months = CAST(SUBSTRING_INDEX(tier_str, ':', 1) AS UNSIGNED);
        SET tier_rate   = CAST(SUBSTRING_INDEX(tier_str, ':', -1) AS DECIMAL(10,2));

        -- TypeScript jaisa: paid_count >= tier_months AND months_completed >= tier_months
        IF paid_count >= tier_months AND months_completed >= tier_months THEN
            SET result = tier_rate;
        END IF;

        SET i = i + 1;
    END WHILE;

    RETURN result;
END;

CREATE FUNCTION GetRDApplicableTierMonths(
    pre_mature_interests_str VARCHAR(500),
    p_account_id INT,
    p_created_at DATETIME,
    onDate VARCHAR(20)
) RETURNS INT
READS SQL DATA
BEGIN
    DECLARE result_months INT DEFAULT 0;
    DECLARE i INT DEFAULT 1;
    DECLARE tier_str VARCHAR(50);
    DECLARE tier_months INT;
    DECLARE tier_rate DECIMAL(10,2);
    DECLARE total_tiers INT;
    DECLARE paid_count INT;
    DECLARE months_completed INT;

    IF pre_mature_interests_str IS NULL OR pre_mature_interests_str = '' THEN
        RETURN 0;
    END IF;

    -- Total paid premiums count
    SELECT COUNT(*) INTO paid_count
    FROM premiums
    WHERE account_id = p_account_id
      AND Paid >= 1
      AND PaidOn IS NOT NULL;

    -- Months completed till onDate
    SET months_completed = TIMESTAMPDIFF(MONTH, DATE(p_created_at), DATE(onDate));

    SET total_tiers = 1 + LENGTH(pre_mature_interests_str)
                        - LENGTH(REPLACE(pre_mature_interests_str, ',', ''));

    WHILE i <= total_tiers DO
        SET tier_str = TRIM(
            SUBSTRING_INDEX(SUBSTRING_INDEX(pre_mature_interests_str, ',', i), ',', -1)
        );
        SET tier_months = CAST(SUBSTRING_INDEX(tier_str, ':', 1) AS UNSIGNED);
        SET tier_rate   = CAST(SUBSTRING_INDEX(tier_str, ':', -1) AS DECIMAL(10,2));

        IF paid_count >= tier_months AND months_completed >= tier_months THEN
            SET result_months = tier_months;
        END IF;

        SET i = i + 1;
    END WHILE;

    RETURN result_months;
END;
`;

        //         const getApplicableRateFunctionSql: string = `
        //         DROP FUNCTION IF EXISTS GetRDApplicableRate;

        //         CREATE FUNCTION GetRDApplicableRate(
        //             pre_mature_interests_str VARCHAR(500),
        //             p_account_id INT,
        //             p_created_at DATETIME,
        //             onDate VARCHAR(20)
        //         ) RETURNS DECIMAL(10,2)
        //         READS SQL DATA
        //         BEGIN
        //         DECLARE result DECIMAL(10,2) DEFAULT 0;
        //         DECLARE i INT DEFAULT 1;
        //     DECLARE tier_str VARCHAR(50);
        //     DECLARE tier_months INT;
        //     DECLARE tier_rate DECIMAL(10,2);
        //     DECLARE total_tiers INT;
        //     DECLARE tier_due_date DATE;
        //     DECLARE premiums_within_cutoff INT;
        //     DECLARE v_offset INT;

        //     IF pre_mature_interests_str IS NULL OR pre_mature_interests_str = '' THEN
        //         RETURN 0;
        //     END IF;

        //     SET total_tiers = 1 + LENGTH(pre_mature_interests_str)
        //                         - LENGTH(REPLACE(pre_mature_interests_str, ',', ''));

        //     WHILE i <= total_tiers DO
        //         SET tier_str = TRIM(
        //             SUBSTRING_INDEX(SUBSTRING_INDEX(pre_mature_interests_str, ',', i), ',', -1)
        //         );
        //         SET tier_months = CAST(SUBSTRING_INDEX(tier_str, ':', 1) AS UNSIGNED);
        //         SET tier_rate   = CAST(SUBSTRING_INDEX(tier_str, ':', -1) AS DECIMAL(10,2));

        //         -- Nth premium ki actual DueDate lo TEMP_PREMIUMS se
        //         SET v_offset = tier_months - 1;
        //         SET tier_due_date = NULL;

        //         SELECT DATE(DueDate) INTO tier_due_date
        //         FROM TEMP_PREMIUMS
        //         WHERE account_id = p_account_id
        //           AND on_date = onDate
        //         ORDER BY id ASC
        //         LIMIT v_offset, 1;

        //         -- Count karo kitni premiums PaidOn <= tier_due_date ke andar hain
        //         SET premiums_within_cutoff = 0;

        //         SELECT COUNT(*) INTO premiums_within_cutoff
        //         FROM (
        //             SELECT PaidOn
        //             FROM TEMP_PREMIUMS
        //             WHERE account_id = p_account_id
        //               AND Paid >= 1
        //               AND on_date = onDate
        //               AND PaidOn <= tier_due_date  -- DueDate tak aani chahiye
        //             ORDER BY id ASC
        //             LIMIT tier_months
        //         ) AS sub;

        //         IF tier_due_date IS NOT NULL
        //            AND premiums_within_cutoff >= tier_months THEN
        //             SET result = tier_rate;
        //         END IF;

        //         SET i = i + 1;
        //     END WHILE;

        //     RETURN result;
        // END;`;
        //         const getApplicableRateFunctionSql: string = `
        //         DROP FUNCTION IF EXISTS GetRDApplicableRate;

        // CREATE FUNCTION GetRDApplicableRate(
        //     pre_mature_interests_str VARCHAR(500),
        //     p_account_id INT,
        //     p_created_at DATETIME,
        //     onDate VARCHAR(20)
        // ) RETURNS DECIMAL(10,2)
        // READS SQL DATA
        // BEGIN
        //     DECLARE result DECIMAL(10,2) DEFAULT 0;
        //     DECLARE i INT DEFAULT 1;
        //     DECLARE tier_str VARCHAR(50);
        //     DECLARE tier_months INT;
        //     DECLARE tier_rate DECIMAL(10,2);
        //     DECLARE total_tiers INT;
        //     DECLARE tier_due_date DATE;
        //     DECLARE premiums_within_cutoff INT;
        //     DECLARE v_offset INT;

        //     IF pre_mature_interests_str IS NULL OR pre_mature_interests_str = '' THEN
        //         RETURN 0;
        //     END IF;

        //     SET total_tiers = 1 + LENGTH(pre_mature_interests_str)
        //                         - LENGTH(REPLACE(pre_mature_interests_str, ',', ''));

        //     WHILE i <= total_tiers DO
        //         SET tier_str = TRIM(
        //             SUBSTRING_INDEX(SUBSTRING_INDEX(pre_mature_interests_str, ',', i), ',', -1)
        //         );
        //         SET tier_months = CAST(SUBSTRING_INDEX(tier_str, ':', 1) AS UNSIGNED);
        //         SET tier_rate   = CAST(SUBSTRING_INDEX(tier_str, ':', -1) AS DECIMAL(10,2));

        //         -- Nth premium ki actual DueDate lo
        //         SET v_offset = tier_months - 1;
        //         SET tier_due_date = NULL;

        //         SELECT DATE(DueDate) INTO tier_due_date
        //         FROM TEMP_PREMIUMS
        //         WHERE account_id = p_account_id
        //           AND on_date = onDate
        //         ORDER BY id ASC
        //         LIMIT v_offset, 1;

        //         SET premiums_within_cutoff = 0;

        //         SELECT COUNT(*) INTO premiums_within_cutoff
        //         FROM (
        //             SELECT PaidOn, DueDate
        //             FROM TEMP_PREMIUMS
        //             WHERE account_id = p_account_id
        //               AND Paid >= 1
        //               AND on_date = onDate
        //               -- Same month-year mein aayi = valid
        //               AND DATE_FORMAT(PaidOn, '%Y-%m') <= DATE_FORMAT(tier_due_date, '%Y-%m')
        //             ORDER BY id ASC
        //             LIMIT tier_months
        //         ) AS sub;

        //         IF tier_due_date IS NOT NULL
        //            AND premiums_within_cutoff >= tier_months THEN
        //             SET result = tier_rate;
        //         END IF;

        //         SET i = i + 1;
        //     END WHILE;

        //     RETURN result;
        // END;`;

        // await this.sequelize.query(revertAccessProcedureSql);
        await this.sequelize.query(getApplicableRateFunctionSql); // <-- yahan add karo
        await this.sequelize.query(revertAccessProcedureSql);

        return previousData;
    }
}
