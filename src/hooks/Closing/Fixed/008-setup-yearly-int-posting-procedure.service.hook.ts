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
export class FDYearlyCLosingSetup extends BaseHook {
    priority = 1;

    constructor(private sequelize: Sequelize) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Closing, any, UserDTO>,
    ): Promise<any> {
        const createdProcedure: string = createTransactionProcedure(
            'ProcessFixedAccountInterestPostingTransactionsYearly',
            {
                readFromTable: 'TempFixedAccountsMonthlyClosing',
                additionalConditions: 'is_maturing = 0 AND CurrentInterest > 0',
                transaction: {
                    debitSide: {
                        transactionRows: [
                            {
                                fieldsMapping: [
                                    {
                                        transactionRowField: 'account_id',
                                        tableField: 'prov_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField:
                                            'interest_posting_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountDr',
                                        tableField: 'CurrentInterest',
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
                                        tableField: 'int_post_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'fd_account_id',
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
                                        tableField: 'prov_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'prov_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'prov_scheme_name',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_type',
                                        tableField: 'prov_scheme_type',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_sub_type',
                                        tableField: 'prov_scheme_sub_type',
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
                                        tableField: 'fd_account_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField:
                                            'transaction_type_id',
                                        tableField:
                                            'interest_posting_transaction_type_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'staff_id',
                                        value: previousData.user.id,
                                    },
                                    {
                                        transactionRowField: 'amountCr',
                                        tableField: 'CurrentInterest',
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
                                        tableField: 'int_post_narration',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField:
                                            'reference_account_id',
                                        tableField: 'fd_account_id',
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
                                        tableField: 'fd_scheme_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'balance_sheet_id',
                                        tableField: 'fd_balance_sheet_id',
                                        type: 'INT',
                                    },
                                    {
                                        transactionRowField: 'scheme_name',
                                        tableField: 'fd_scheme_name',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_type',
                                        tableField: 'fd_scheme_type',
                                        type: 'VARCHAR(255)',
                                    },
                                    {
                                        transactionRowField: 'scheme_sub_type',
                                        tableField: 'fd_scheme_sub_type',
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
                            tableField: 'interest_posting_transaction_type_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'staff_id',
                            value: previousData.user.id,
                        },
                        {
                            transactionField: 'reference_id',
                            tableField: 'fd_account_id',
                            type: 'INT',
                        },
                        {
                            transactionField: 'branch_id',
                            tableField: 'branch_id',
                        },
                        // {
                        //     transactionField: 'narration',
                        //     value: '"Interest posting in FD Account Yearly"',
                        // },
                        {
                            transactionField: 'Narration',
                            tableField: 'int_post_narration',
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

        return previousData;
    }
}
