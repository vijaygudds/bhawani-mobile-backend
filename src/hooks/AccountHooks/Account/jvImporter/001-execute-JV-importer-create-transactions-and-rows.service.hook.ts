import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Op, Sequelize, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class ExecuteCSVImporterCreateAssociationForAccountAndRo extends BaseHook {
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        // private qnatkControllerService: BhawaniQnatkControllerService,
        private transactionService: TransactionService,
        // private sequelize: Sequelize,
        // private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<Account>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('JV Importer:', previousData.data);
        // throw new Error('JV Importer');
        if (previousData.data && previousData.data.accountArray) {
            for (let row of previousData.data.accountArray) {
                // Trim all string values in the row
                row = Object.fromEntries(
                    Object.entries(row).map(([key, value]) => [
                        key,
                        this.trim(value),
                    ]),
                );

                // Skip rows where Transaction is null
                if (row.Transaction === null) {
                    continue;
                }
                const drAccount = await this.accountModel.findOne({
                    where: {
                        AccountNumber: row.DR_Account,
                    },
                    transaction,
                });
                if (!drAccount) {
                    throw new ValidationException({
                        DR_Account: [`${row.DR_Account} not Found`],
                    });
                }
                const crAccount = await this.accountModel.findOne({
                    where: {
                        AccountNumber: row.CR_Account,
                    },
                    transaction,
                });
                if (!crAccount) {
                    throw new ValidationException({
                        CR_Account: [`${row.CR_Account} not Found`],
                    });
                }
                const trType =
                    await this.transactionService.getTransactionTypeId(
                        row.Transaction_Type,
                    );
                if (!trType) {
                    throw new ValidationException({
                        Transaction_Type: [`${row.Transaction_Type} not Found`],
                    });
                }

                // try {
                const transactionDate =
                    row.transaction_date ?? previousData.user.workingDate;
                console.log('transactionDate', transactionDate);
                // throw new Error('trans');
                const trans = this.transactionService.createNewTransaction(
                    trType,
                    previousData.user.branch_id,
                    row.Narration,
                    transactionDate,
                    previousData.user.id,
                    false,
                    transaction,
                    0,
                    'cash',
                    '',
                );

                await trans.addDebitAccount(
                    drAccount.AccountNumber,
                    row.DR_Amount,
                );

                await trans.addCreditAccount(
                    crAccount.AccountNumber,
                    row.CR_Amount,
                );

                await trans.execute();
                // } catch (error) {
                //     console.error(
                //         `Error processing transaction ${row.Transaction}:`,
                //         error,
                //     );
                //     // You might want to handle this error according to your application's needs
                // }
            }
        }

        return previousData;
    }
    // Helper function to trim whitespace
    private trim(value: any): any {
        if (typeof value === 'string') {
            return value.trim();
        }
        return value;
    }
}
