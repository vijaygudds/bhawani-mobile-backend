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
            DROP TABLE IF EXISTS TempAgentTDSRevertYearlyClosing;
            `);

        const createTableSql: string = `
            

            CREATE TABLE IF NOT EXISTS TempAgentTDSRevertYearlyClosing (
                id INT NOT NULL AUTO_INCREMENT,
                on_date VARCHAR(20),
                branch_id INT,
                branch_code VARCHAR(10),
                transaction_tds_revert_type_id INT,

                agent_id INT,
                agent_code VARCHAR(255),
                agent_created_at VARCHAR(20),
                agent_member_name VARCHAR(255),
                
                sb_account_id INT,
                sb_AccountNumber VARCHAR(255),
                sb_scheme_id INT,
                sb_scheme_name VARCHAR(255),
                sb_scheme_type VARCHAR(255),
                sb_scheme_sub_type VARCHAR(255),
                sb_balance_sheet_id INT,
                
                dr_account_id INT,
                dr_AccountNumber VARCHAR(255),
                dr_created_at VARCHAR(20),
                dr_scheme_id INT,
                dr_scheme_name VARCHAR(255),
                dr_scheme_type VARCHAR(255),
                dr_scheme_sub_type VARCHAR(255),
                dr_balance_sheet_id INT,
                
                totalCommission DECIMAL(20,3),
                totalTDS DECIMAL(20,3),
                totalNetCommission DECIMAL(20,3),
                narration VARCHAR(255),
                related_branch_id INT,
                saving_branch_id INT,
                
                in_related_branch_bad_for_saving INT,
                in_saving_branch_bad_for_related INT,
                
                in_related_branch_bad_for_saving_name VARCHAR(255),
                rel_scheme_name VARCHAR(255),
                rel_scheme_id INT,
                rel_scheme_type VARCHAR(255),
                rel_scheme_sub_type VARCHAR(255),
                rel_balance_sheet_id INT,
                
                in_saving_branch_bad_for_related_name VARCHAR(255),
                sav_scheme_name VARCHAR(255),
                sav_scheme_id INT,
                sav_scheme_type VARCHAR(255),
                sav_scheme_sub_type VARCHAR(255),
                sav_balance_sheet_id INT,
                
                UUID VARCHAR(255),
                PRIMARY KEY (id)
            )${engine};`;

        const createdProcedureForSameBranch: string =
            createTransactionProcedure(
                'ProcessAgentTdsRevertTransactionsYearly',
                {
                    readFromTable: 'TempAgentTDSRevertYearlyClosing',
                    additionalConditions:
                        ' totalTDS > 0 and related_branch_id = saving_branch_id',
                    transaction: {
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
                                                'transaction_tds_revert_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountDr',
                                            tableField: 'totalTDS',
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
                                            tableField: 'narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'dr_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'accounts_in_side',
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
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'dr_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'dr_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'dr_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'dr_scheme_sub_type',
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
                                            tableField: 'sb_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'transaction_type_id',
                                            tableField:
                                                'transaction_tds_revert_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountCr',
                                            tableField: 'totalTDS',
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
                                            tableField: 'narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'sb_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'accounts_in_side',
                                            value: 1,
                                        },
                                        {
                                            transactionRowField: 'side',
                                            value: '"CR"',
                                        },
                                        {
                                            transactionRowField: 'scheme_id',
                                            tableField: 'sb_scheme_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'sb_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'sb_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'sb_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'sb_scheme_sub_type',
                                            type: 'VARCHAR(255)',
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
                                tableField: 'transaction_tds_revert_type_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'staff_id',
                                value: previousData.user.id,
                            },
                            {
                                transactionField: 'reference_id',
                                tableField: 'sb_account_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'branch_id',
                                tableField: 'branch_id',
                            },
                            // {
                            //     transactionField: 'narration',
                            //     value: '"Yearly/Maturity Interest posting to"',
                            // },
                            {
                                transactionField: 'Narration',
                                tableField: 'narration',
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

        const createdProcedureForDiffBranchPart1: string =
            createTransactionProcedure(
                'ProcessAgentTdsRevertTransactionsYearlyPart1',
                {
                    readFromTable: 'TempAgentTDSRevertYearlyClosing',
                    additionalConditions:
                        ' totalTDS > 0 and related_branch_id <> saving_branch_id',
                    transaction: {
                        debitSide: {
                            transactionRows: [
                                {
                                    fieldsMapping: [
                                        {
                                            transactionRowField: 'account_id',
                                            tableField:
                                                'in_related_branch_bad_for_saving',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'transaction_type_id',
                                            tableField:
                                                'transaction_tds_revert_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountDr',
                                            tableField: 'totalTDS',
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
                                            tableField: 'saving_branch_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'Narration',
                                            tableField: 'narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField:
                                                'in_related_branch_bad_for_saving',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'accounts_in_side',
                                            value: 1,
                                        },
                                        {
                                            transactionRowField: 'side',
                                            value: '"DR"',
                                        },
                                        {
                                            transactionRowField: 'scheme_id',
                                            tableField: 'rel_scheme_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'rel_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'rel_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'rel_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'rel_scheme_sub_type',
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
                                            tableField: 'sb_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'transaction_type_id',
                                            tableField:
                                                'transaction_tds_revert_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountCr',
                                            tableField: 'totalTDS',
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
                                            tableField: 'narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'sb_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'accounts_in_side',
                                            value: 1,
                                        },
                                        {
                                            transactionRowField: 'side',
                                            value: '"CR"',
                                        },
                                        {
                                            transactionRowField: 'scheme_id',
                                            tableField: 'sb_scheme_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'sb_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'sb_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'sb_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'sb_scheme_sub_type',
                                            type: 'VARCHAR(255)',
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
                                tableField: 'transaction_tds_revert_type_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'staff_id',
                                value: previousData.user.id,
                            },
                            {
                                transactionField: 'reference_id',
                                tableField: 'sb_account_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'branch_id',
                                tableField: 'saving_branch_id',
                            },
                            // {
                            //     transactionField: 'narration',
                            //     value: '"Yearly/Maturity Interest posting to"',
                            // },
                            {
                                transactionField: 'Narration',
                                tableField: 'narration',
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

        const createdProcedureForDiffBranchPart2: string =
            createTransactionProcedure(
                'ProcessAgentTdsRevertTransactionsYearlyPart2',
                {
                    readFromTable: 'TempAgentTDSRevertYearlyClosing',
                    additionalConditions:
                        ' totalTDS > 0 and related_branch_id <> saving_branch_id',
                    transaction: {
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
                                                'transaction_tds_revert_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountDr',
                                            tableField: 'totalTDS',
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
                                            tableField: 'narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'dr_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'accounts_in_side',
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
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'dr_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'dr_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'dr_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'dr_scheme_sub_type',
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
                                            tableField:
                                                'in_saving_branch_bad_for_related',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'transaction_type_id',
                                            tableField:
                                                'transaction_tds_revert_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountCr',
                                            tableField: 'totalTDS',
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
                                            tableField: 'saving_branch_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'Narration',
                                            tableField: 'narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'sb_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'accounts_in_side',
                                            value: 1,
                                        },
                                        {
                                            transactionRowField: 'side',
                                            value: '"CR"',
                                        },
                                        {
                                            transactionRowField: 'scheme_id',
                                            tableField: 'sav_scheme_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'sav_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'sav_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'sav_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'sav_scheme_sub_type',
                                            type: 'VARCHAR(255)',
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
                                tableField: 'transaction_tds_revert_type_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'staff_id',
                                value: previousData.user.id,
                            },
                            {
                                transactionField: 'reference_id',
                                tableField: 'sb_account_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'branch_id',
                                tableField: 'branch_id',
                            },
                            // {
                            //     transactionField: 'narration',
                            //     value: '"Yearly/Maturity Interest posting to"',
                            // },
                            {
                                transactionField: 'Narration',
                                tableField: 'narration',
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
        await this.sequelize.query(createdProcedureForSameBranch);
        await this.sequelize.query(createdProcedureForDiffBranchPart1);
        await this.sequelize.query(createdProcedureForDiffBranchPart2);

        return previousData;
    }
}
