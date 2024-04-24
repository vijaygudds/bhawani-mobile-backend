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
export class MISDailyCLosingCreateTableProcedure extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const createdProcedure: string = createTransactionProcedure(
            'ProcessMISAccountInterestPostingToAccountsTransactionsDaily',
            {
                readFromTable: 'TempMISAccountsDailyClosing',
                transaction: {
                    creditSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'mis_account_id',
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
                                        tableField: 'PostInterest',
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
                                        tableField: 'int_posting_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'int_dr_account_id',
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
                                        tableField: 'mis_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'mis_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'mis_scheme_name',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_type',
                                        tableField: 'mis_scheme_type',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_sub_type',
                                        tableField: 'mis_scheme_sub_type',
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
                                        tableField: 'int_dr_account_id',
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
                                        tableField: 'PostInterest',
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
                                        tableField: 'int_posting_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'mis_account_id',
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
                                        tableField: 'int_dr_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'int_dr_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'int_dr_scheme_name',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_type',
                                        tableField: 'int_dr_scheme_type',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_sub_type',
                                        tableField: 'int_dr_scheme_sub_type',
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
                            tableField: 'int_transaction_type_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'staff_id',
                            value: previousData.user.id,
                        },
                        {
                            transactionField: 'reference_id',
                            tableField: 'mis_account_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'branch_id',
                            tableField: 'branch_id',
                        },
                        // {
                        //     transactionField: 'narration',
                        //     value: '"BEING MATURITY AMOUNT TRANSFER FORM UDRMIS102 TO UDRSB102 ON DATE-16/03/2024"',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'int_posting_narration',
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
        const createdProcedureTransferMisToSAving: string =
            createTransactionProcedure(
                'ProcessMISAccountTransferSavingDepositDaily',
                {
                    readFromTable: 'TempMISAccountsDailyClosing',
                    transaction: {
                        debitSide: {
                            transactionRows: [
                                {
                                    fieldsMapping: [
                                        {
                                            transactionRowField: 'account_id',
                                            tableField: 'mis_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'transaction_type_id',
                                            tableField:
                                                'int_transaction_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountDr',
                                            tableField: 'PostInterest',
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
                                            tableField: 'sb_deposit_narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'int_dr_account_id',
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
                                            tableField: 'mis_scheme_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField: 'mis_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'mis_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'mis_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'mis_scheme_sub_type',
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
                                            tableField: 'sb_cr_account_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'transaction_type_id',
                                            tableField:
                                                'int_transaction_type_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'staff_id',
                                            value: previousData.user.id,
                                        },
                                        {
                                            transactionRowField: 'amountCr',
                                            tableField: 'PostInterest',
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
                                            tableField: 'sb_deposit_narration',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'reference_account_id',
                                            tableField: 'sb_cr_account_id',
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
                                            tableField: 'sb_cr_scheme_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField:
                                                'balance_sheet_id',
                                            tableField:
                                                'sb_cr_balance_sheet_id',
                                            type: 'INT',
                                        },
                                        {
                                            transactionRowField: 'scheme_name',
                                            tableField: 'sb_cr_scheme_name',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField: 'scheme_type',
                                            tableField: 'sb_cr_scheme_type',
                                            type: 'VARCHAR(255)',
                                        },
                                        {
                                            transactionRowField:
                                                'scheme_sub_type',
                                            tableField: 'sb_cr_scheme_sub_type',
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
                                tableField: 'int_transaction_type_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'staff_id',
                                value: previousData.user.id,
                            },
                            {
                                transactionField: 'reference_id',
                                tableField: 'mis_account_id',
                                type: 'INT',
                            },
                            {
                                transactionField: 'branch_id',
                                tableField: 'branch_id',
                            },
                            // {
                            //     transactionField: 'narration',
                            //     value: '"BEING MATURITY AMOUNT TRANSFER FORM UDRMIS102 TO UDRSB102 ON DATE-16/03/2024"',
                            // },
                            {
                                transactionField: 'Narration',
                                tableField: 'sb_deposit_narration',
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

        await this.sequelize.query(createdProcedure);
        await this.sequelize.query(createdProcedureTransferMisToSAving);

        return previousData;
    }
}
