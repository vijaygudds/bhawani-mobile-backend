import { Injectable } from '@nestjs/common';
import { ActionExecuteParams, Hook } from 'src/qnatk/src';
import { UserDTO } from '../../../dto/user-token.dto';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Sequelize } from 'sequelize-typescript';
import { HookNames } from '../../../dto/Hooks';
import Closing from '../../../models/Closing';
import { createTransactionProcedure } from '../../../helper/procedure-creator';
import { createMemorandumTransactionProcedure } from 'src/helper/memorandum-procedure-creator';

@Hook(HookNames.BEFORE_TRANSACTION_BRANCH_CLOSING)
@Injectable()
export class FDMonthlyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempLoanPremiumUpdate;
            DROP TABLE IF EXISTS TempLoanAccountsInterestPanelties;
            `);

        const createTableSql: string = `
        CREATE TABLE IF NOT EXISTS TempLoanPremiumUpdate (
                id INT NOT NULL AUTO_INCREMENT,
                pnt_transaction_type_id INT,
                account_id INT,
                premium_id INT,
                AccountNumber VARCHAR(255),
                scheme_id INT,
                scheme_name VARCHAR(255),
                scheme_type VARCHAR(255),
                scheme_sub_type VARCHAR(255),
                balance_sheet_id INT,
                account_penalty INT,

                pnt_account_id INT,
                pnt_AccountNumber VARCHAR(255),
                pnt_scheme_id INT,
                pnt_scheme_name VARCHAR(255),
                pnt_scheme_type VARCHAR(255),
                pnt_scheme_sub_type VARCHAR(255),
                pnt_balance_sheet_id INT,

                branch_id INT,
                DueDate DATE,
                Amount DECIMAL(10, 2),
                Paid BOOLEAN,
                due_emi INT,
                overdue_emi INT,
                overdue_emi_amount INT,
                panelty DECIMAL(10, 2),
                panelty_grace INT,
                dealer_panelty_per_day DECIMAL(10, 2),
                PaneltyCharged DECIMAL(10, 2),
                PaneltyPosted DECIMAL(10, 2),
                new_panelty_charged DECIMAL(10, 2),
                pnt_narration VARCHAR(255),
                on_date VARCHAR(20),
                PRIMARY KEY (id)
            )${engine};
            
            CREATE TABLE IF NOT EXISTS TempLoanAccountsInterestPanelties (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                int_transaction_type_id INT,
                pnt_transaction_type_id INT,
                branch_id INT,
                branch_code VARCHAR(10),
                
                ln_account_id INT,
                ln_AccountNumber VARCHAR(255),
                ln_created_at VARCHAR(20),
                ln_scheme_id INT,
                ln_scheme_name VARCHAR(255),
                ln_balance_sheet_id INT,
                
                int_account_id INT,
                int_AccountNumber VARCHAR(255),
                int_scheme_id INT,
                int_scheme_name VARCHAR(255),
                int_scheme_type VARCHAR(255),
                int_scheme_sub_type VARCHAR(255),
                int_balance_sheet_id INT,
                
                pnt_account_id INT,
                pnt_AccountNumber VARCHAR(255),
                pnt_scheme_id INT,
                pnt_scheme_name VARCHAR(255),
                pnt_scheme_type VARCHAR(255),
                pnt_scheme_sub_type VARCHAR(255),
                pnt_balance_sheet_id INT,
                
                dealer_id VARCHAR(255),
                dealer_name VARCHAR(255),
                Interest DECIMAL(10, 2),
                LoanAmount DECIMAL(10, 2),
                NumberOfPremiums INT,
                ReducingOrFlatRate VARCHAR(50),
                panelty DECIMAL(10, 2),
                panelty_grace INT,
                total_due_panelty DECIMAL(10, 2),
                last_emi VARCHAR(20),
                next_due_date VARCHAR(20),
                calculated_interest DECIMAL(10, 0),
                int_narration VARCHAR(255),
                PRIMARY KEY (id)
            )${engine};`;

        // const createdRecursiveCalcProcedure = `

        //     DROP PROCEDURE IF EXISTS CalculateReducingInterest;

        //     CREATE PROCEDURE CalculateReducingInterest(
        //         IN onDate VARCHAR(20)
        //     )
        //     BEGIN
        //         DECLARE done INT DEFAULT FALSE;
        //         DECLARE v_a_id INT;
        //         DECLARE emi DECIMAL(10,2);
        //         DECLARE a_rate DECIMAL(10,4);  -- Monthly interest rate (converted from annual rate)
        //         DECLARE a_premiums INT;
        //         DECLARE bb DECIMAL(10,2);
        //         DECLARE v_previous_premiums INT;
        //         DECLARE int_dd DECIMAL(10,2);
        //         DECLARE pre_dd DECIMAL(10,2);
        //         DECLARE end_dd DECIMAL(10,2);
        //         DECLARE v_test VARCHAR(255);
        //         DECLARE counter INT;
        //         DECLARE cur CURSOR FOR
        //             SELECT ln_account_id,
        //                 Interest,
        //                 (LoanAmount * (Interest / 1200) /
        //                 (1 - POW(1 + (Interest / 1200), -NumberOfPremiums))) AS emi,  -- PMT calculation using the actual interest rate field
        //                 LoanAmount,
        //                 (Interest / 1200) AS monthly_rate  -- Convert annual percentage rate to monthly decimal rate
        //             FROM TempLoanAccountsInterestPanelties
        //             WHERE ReducingOrFlatRate = 'Reducing' AND on_date = onDate;
        //         DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

        //         OPEN cur;

        //         read_loop: LOOP
        //             FETCH cur INTO v_a_id, v_test, emi, bb, a_rate;
        //             IF done THEN
        //                 LEAVE read_loop;
        //             END IF;

        //             SET counter = 1;

        //             -- debug in TEMP_LOG with (on_date, msg) msg is concatenated string of debug values whats going on in here
        //             INSERT INTO TEMP_LOG (on_date, msg) VALUES (onDate, CONCAT('v_a_id: ', v_a_id, 'v_test: ', v_test));

        //             -- Calculate interest for previously paid premiums
        //             SELECT COUNT(*) INTO v_previous_premiums
        //             FROM premiums
        //             WHERE account_id = v_a_id AND DueDate <= onDate
        //             ORDER BY id ASC;

        //             WHILE counter <= v_previous_premiums DO
        //                 SET int_dd = bb * a_rate;  -- Calculate interest based on the current balance
        //                 SET pre_dd = emi - int_dd;  -- Update the balance by deducting the principal part of the EMI
        //                 SET end_dd = bb - pre_dd;  -- Accumulate interest
        //                 SET bb = bb - pre_dd;  -- Accumulate interest
        //                 SET counter = counter + 1;
        //             END WHILE;

        //             UPDATE TempLoanAccountsInterestPanelties
        //             SET calculated_interest = int_dd  -- Update with the accumulated interest
        //             WHERE ln_account_id = v_a_id
        //             and on_date = onDate;

        //         END LOOP;

        //         CLOSE cur;
        //     END;
        // `;

        const createdRecursiveCalcProcedure = ` DROP PROCEDURE IF EXISTS CalculateReducingInterest;

CREATE PROCEDURE CalculateReducingInterest(
    IN onDate VARCHAR(20)
)
BEGIN
    DECLARE done INT DEFAULT FALSE;
    DECLARE v_a_id INT;
    DECLARE v_interest DECIMAL(10,4);
    DECLARE emi DECIMAL(15,4);  -- ← Increased precision
    DECLARE a_rate DECIMAL(15,10);  -- ← Increased precision for rate
    DECLARE bb DECIMAL(15,4);  -- ← Increased precision
    DECLARE v_premium_count INT;
    DECLARE int_dd DECIMAL(15,4);  -- ← Increased precision
    DECLARE pre_dd DECIMAL(15,4);  -- ← Increased precision
    DECLARE counter INT;
    
    DECLARE cur CURSOR FOR 
        SELECT ln_account_id,
            Interest,
            (LoanAmount * (Interest / 1200) / 
            (1 - POW(1 + (Interest / 1200), -NumberOfPremiums))) AS emi,
            LoanAmount, 
            (Interest / 1200) AS monthly_rate
        FROM TempLoanAccountsInterestPanelties
        WHERE ReducingOrFlatRate = 'Reducing' AND on_date = onDate;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

    OPEN cur;

    read_loop: LOOP
        FETCH cur INTO v_a_id, v_interest, emi, bb, a_rate;
        IF done THEN
            LEAVE read_loop;
        END IF;

        SET counter = 1;

        -- Find which premium is due on onDate
        SELECT COUNT(*) INTO v_premium_count
        FROM premiums
        WHERE account_id = v_a_id AND DueDate <= onDate;

        -- Debug
        INSERT INTO TEMP_LOG (on_date, msg) 
        VALUES (onDate, CONCAT(
            'Account:', v_a_id,
            ' Premium#:', v_premium_count,
            ' EMI:', ROUND(emi, 2),
            ' Rate:', a_rate,
            ' LoanAmt:', bb
        ));

        -- Calculate interest for the premium due on onDate
        WHILE counter <= v_premium_count DO
            SET int_dd = bb * a_rate;
            SET pre_dd = emi - int_dd;
            SET bb = bb - pre_dd;
            
            -- Debug each iteration
            IF counter = v_premium_count THEN
                INSERT INTO TEMP_LOG (on_date, msg) 
                VALUES (onDate, CONCAT(
                    'Final: Interest=', ROUND(int_dd, 2),
                    ' Principal=', ROUND(pre_dd, 2),
                    ' Balance=', ROUND(bb, 2)
                ));
            END IF;
            
            SET counter = counter + 1;
        END WHILE;

        -- Store the interest with proper rounding
        UPDATE TempLoanAccountsInterestPanelties
        SET calculated_interest = ROUND(int_dd, 0)
        WHERE ln_account_id = v_a_id
        AND on_date = onDate;

    END LOOP;

    CLOSE cur;
END`;

        const createdProcedure: string = createMemorandumTransactionProcedure(
            'ProcessLoanAccountsMemoPanelty',
            {
                readFromTable: 'TempLoanPremiumUpdate',
                additionalConditions: 'new_panelty_charged > 0',
                transaction: {
                    creditSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'pnt_account_id',
                                        type: 'INT',
                                    },
                                    // {
                                    //     transactionRowField:
                                    //         'transaction_type_id',
                                    //     tableField: 'pnt_transaction_type_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'staff_id',
                                    //     value: previousData.user.id,
                                    // },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'new_panelty_charged',
                                        type: 'DECIMAL(10,2)',
                                    },
                                    {
                                        transactionRowField: 'created_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    // {
                                    //     transactionRowField: 'updated_at',
                                    //     tableField: 'on_date',
                                    //     type: 'VARCHAR(20)',
                                    // },
                                    // {
                                    //     transactionRowField: 'branch_id',
                                    //     tableField: 'branch_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'Narration',
                                    //     // value: `"Penal Interest Received On Loan Account From : on_date"`,
                                    //     tableField: 'pnt_narration',
                                    //     type: 'VARCHAR(255)',
                                    // },
                                    // {
                                    //     transactionRowField:
                                    //         'reference_account_id',
                                    //     tableField: 'pnt_account_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'accounts_in_side',
                                    //     value: 1,
                                    // },
                                    // {
                                    //     transactionRowField: 'side',
                                    //     value: "'CR'",
                                    // },
                                    // {
                                    //     transactionRowField: 'scheme_id',
                                    //     tableField: 'pnt_scheme_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'balance_sheet_id',
                                    //     tableField: 'pnt_balance_sheet_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'scheme_name',
                                    //     tableField: 'pnt_scheme_name',
                                    //     type: 'VARCHAR(255)',
                                    // },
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
                                        tableField: 'account_id',
                                        type: 'INT',
                                    },
                                    // {
                                    //     transactionRowField:
                                    //         'transaction_type_id',
                                    //     tableField: 'pnt_transaction_type_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'staff_id',
                                    //     value: previousData.user.id,
                                    // },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'new_panelty_charged',
                                        type: 'DECIMAL(10,2)',
                                    },
                                    {
                                        transactionRowField: 'created_at',
                                        tableField: 'on_date',
                                        type: 'VARCHAR(20)',
                                    },
                                    // {
                                    //     transactionRowField: 'updated_at',
                                    //     tableField: 'on_date',
                                    //     type: 'VARCHAR(20)',
                                    // },
                                    // {
                                    //     transactionRowField: 'branch_id',
                                    //     tableField: 'branch_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'Narration',
                                    //     // value: `"Penal Interest Received On Loan Account From : on_date"`,
                                    //     tableField: 'pnt_narration',
                                    //     type: 'VARCHAR(255)',
                                    // },
                                    // {
                                    //     transactionRowField:
                                    //         'reference_account_id',
                                    //     tableField: 'account_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'accounts_in_side',
                                    //     value: 1,
                                    // },
                                    // {
                                    //     transactionRowField: 'side',
                                    //     value: "'DR'",
                                    // },
                                    // {
                                    //     transactionRowField: 'scheme_id',
                                    //     tableField: 'scheme_id',
                                    //     type: 'INT',
                                    // },
                                    // {
                                    //     transactionRowField: 'balance_sheet_id',
                                    //     tableField: 'balance_sheet_id',
                                    //     type: 'INT',
                                    // },
                                ],
                            },
                        ],
                        isStatic: false,
                    },
                    singleTransaction: false,
                    fieldMapping: [
                        {
                            transactionField: 'memorandum_type',
                            value: '"PenaltyAccountAmountDeposit"',
                            type: 'VARCHAR(255)',
                        },
                        {
                            transactionField: 'name',
                            value: 0,
                        },
                        {
                            transactionField: 'staff_id',
                            value: previousData.user.id,
                        },
                        // {
                        //     transactionField: 'reference_id',
                        //     tableField: 'account_id',
                        //     type: 'INT',
                        // },
                        {
                            transactionField: 'branch_id',
                            tableField: 'branch_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'narration',
                            // value: `"Penal Interest Received On Loan Account From : on_date"`,
                            tableField: 'pnt_narration',
                            type: 'VARCHAR(255)',
                        },
                        {
                            transactionField: 'created_at',
                            tableField: 'on_date',
                            type: 'VARCHAR(20)',
                        },
                        // {
                        //     transactionField: 'updated_at',
                        //     tableField: 'on_date',
                        //     type: 'VARCHAR(20)',
                        // },
                    ],
                },
            },
        );

        const createdInterestPostProcedure: string = createTransactionProcedure(
            'ProcessLoanAccountsInterestProcedure',
            {
                readFromTable: 'TempLoanAccountsInterestPanelties',
                additionalConditions: 'calculated_interest > 0 ',
                transaction: {
                    creditSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'int_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField: 'int_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'calculated_interest',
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
                                        tableField: 'int_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'int_account_id',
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
                                        tableField: 'int_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'int_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'int_scheme_name',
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
                                        tableField: 'ln_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField: 'int_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'calculated_interest',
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
                                        tableField: 'int_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'ln_account_id',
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
                                        tableField: 'ln_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'ln_balance_sheet_id',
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
                            tableField: 'int_transaction_type_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'staff_id',
                            value: previousData.user.id,
                        },
                        {
                            transactionField: 'reference_id',
                            tableField: 'ln_account_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'branch_id',
                            tableField: 'branch_id',
                        },
                        // {
                        //     transactionField: 'narration',
                        //     value: '"Interest posting in Loan Account ln_AccountNumber"',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'int_narration',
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
        console.log('vijay', createdProcedure);
        await this.sequelize.query(createTableSql);
        await this.sequelize.query(createdRecursiveCalcProcedure);
        await this.sequelize.query(createdProcedure);
        await this.sequelize.query(createdInterestPostProcedure);

        return previousData;
    }
}
