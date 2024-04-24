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
export class DefaultYearlyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const engine = previousData.data.dry_run ? 'ENGINE=MyISAM' : '';
        await this.sequelize.query(`
            DROP TABLE IF EXISTS TempDefaultAccountDepreciations;
            `);

        const createTableSql: string = `
            CREATE TABLE IF NOT EXISTS TempDefaultAccountDepreciations (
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
                dr_AccountNumber VARCHAR(255),
                dr_scheme_id INT,
                dr_scheme_name VARCHAR(255),
                dr_scheme_type VARCHAR(255),
                dr_scheme_sub_type VARCHAR(255),
                dr_balance_sheet_id INT,
                cr_created_at VARCHAR(20),
                OpeningBalanceCr DECIMAL(10, 2),
                OpeningBalanceDr DECIMAL(10, 2),
                CurrentBalanceDr DECIMAL(10, 2),
                CurrentBalanceCr DECIMAL(10, 2),
                CBCr_Before_Sep DECIMAL(10, 2),
                CBDr_Before_Sep DECIMAL(10, 2),
                CBCr_After_Sep DECIMAL(10, 2),
                CBDr_After_Sep DECIMAL(10, 2),
                ClosingBalanceBefore_Sep DECIMAL(10, 2),
                ClosingBalanceAfter_Sep DECIMAL(10, 2),
                isDepriciable BOOLEAN,
                DepriciationPercentAfterSep DECIMAL(10, 2),
                DepriciationPercentBeforeSep DECIMAL(10, 2),
                DepreciationAmount DECIMAL(10, 2),
                DepBeforeSepAmount DECIMAL(10, 2),
                DepAfterSepAmount DECIMAL(10, 2),
                beforeSepNarration VARCHAR(255),
                afterSepNarration VARCHAR(255),
                PRIMARY KEY (id)
            )${engine};
            `;

        const createdProcedure: string = createTransactionProcedure(
            'ProcessDepreciationCalculationBeforeSep',
            {
                readFromTable: 'TempDefaultAccountDepreciations',
                additionalConditions: 'DepBeforeSepAmount > 0',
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
                                        tableField: 'transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'DepBeforeSepAmount',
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
                                        tableField: 'beforeSepNarration',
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
                                        tableField: 'transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'DepBeforeSepAmount',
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
                                        tableField: 'beforeSepNarration',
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
                            tableField: 'transaction_type_id',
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
                        //     value: '"Depreciation amount calculated full rate (DepriciationPercentBeforeSep)"',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'beforeSepNarration',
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
        const createdProcedureAfterSep: string = createTransactionProcedure(
            'ProcessDepreciationCalculationAfterSep',
            {
                readFromTable: 'TempDefaultAccountDepreciations',
                additionalConditions: 'DepAfterSepAmount > 0',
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
                                        tableField: 'transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'DepAfterSepAmount',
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
                                        tableField: 'afterSepNarration',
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
                                        tableField: 'transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'DepAfterSepAmount',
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
                                        tableField: 'afterSepNarration',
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
                            tableField: 'transaction_type_id',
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
                        //     value: '"Depreciation amount calculated Half rate (DepriciationPercentAfterSep)"',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'afterSepNarration',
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

        await this.sequelize.query(createTableSql);
        await this.sequelize.query(createdProcedure);
        await this.sequelize.query(createdProcedureAfterSep);

        return previousData;
    }
}
