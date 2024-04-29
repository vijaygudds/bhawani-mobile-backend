import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';

import { SPACE, TRA_JV_ENTRY, TRA_TDS } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { DefaultAccountTDSDataDTO } from './tds-account.dto';

@Injectable()
export class ValidateDefaultAccountDataAndCreateJVTransaction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountTDSDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<
            DefaultAccount,
            DefaultAccountTDSDataDTO,
            UserDTO
        >
    > {
        console.log('previousData.data.gstEntry  ===  ', previousData.data);

        await this.validateData(previousData.data, DefaultAccountTDSDataDTO);

        console.log('previousModelInstance-deposit => ', previousData.data);
        const branchCode = (await previousData.modelInstance.$get('branch'))
            .Code;
        let totalDrAmount = previousData.data.Amount;

        const totalCrAmount = previousData.data.credit_amount;

        const narration = previousData.data.narration;
        // if (!narration)
        //     narration =
        //         'Being cash deposited in ' +
        //         SPACE +
        //         previousData.modelInstance.AccountNumber +
        //         SPACE +
        //         'By';
        //TRA_JV_ENTRY type transaction
        const trans = this.transactionService.createNewTransaction(
            await this.transactionService.getTransactionTypeId(TRA_JV_ENTRY),
            previousData.user.branch_id,
            narration,
            previousData.user.workingDate.toString(),
            previousData.user.id,
            false,
            transaction,
            previousData.modelInstance.id,
        );

        const gstString = previousData.data.tax['label'].split(' ')[0];

        console.log('Prucase Data Tax string ===>>>>> ', gstString);
        if (gstString === 'GST') {
            const sgstPercentage = previousData.data.tax['value'] / 2;
            const cgstPercentage = previousData.data.tax['value'] / 2;
            const sgstAccountNumber: string =
                branchCode + SPACE + 'SGST' + SPACE + sgstPercentage + '%';
            // console.log('sgstAccountNumber', sgstAccountNumber);
            const sgstAccount =
                await this.accountService.getAccountByAccountNumber(
                    sgstAccountNumber,
                    transaction,
                );
            const cgstAccountNumber =
                branchCode + SPACE + 'CGST' + SPACE + cgstPercentage + '%';
            // console.log('cgstAccountNumber', cgstAccountNumber);
            const cgstAccount =
                await this.accountService.getAccountByAccountNumber(
                    cgstAccountNumber,
                    transaction,
                );
            const sgstAmount = parseFloat(
                (((previousData.data.gst_amount / 2) * 100) / 100).toFixed(3),
            );
            const cgstAmount = parseFloat(
                (((previousData.data.gst_amount / 2) * 100) / 100).toFixed(3),
            );
            await trans.addDebitAccount(sgstAccount.AccountNumber, sgstAmount);
            totalDrAmount += sgstAmount;
            console.log('sgstAmount =>>>>', sgstAccount);
            console.log('totalDrAmount =>>>>', totalDrAmount);

            await trans.addDebitAccount(cgstAccount.AccountNumber, cgstAmount);
            console.log('totalcgstAmount =>>>>', cgstAmount);
            totalDrAmount += cgstAmount;
            console.log('totalDrAmount =>>>>', totalDrAmount);
        } else if (gstString == 'IGST') {
            const igstAccountNumber: string =
                branchCode +
                SPACE +
                gstString +
                SPACE +
                previousData.data.tax['value'] +
                '%';
            console.log('igstAccountNumber =>>>>', igstAccountNumber);
            const IGSTAccount =
                await this.accountService.getAccountByAccountNumber(
                    igstAccountNumber,
                    transaction,
                );
            await trans.addDebitAccount(
                IGSTAccount.AccountNumber,
                previousData.data.gst_amount,
            );
            console.log('totalTaxAmount =>>>>', previousData.data.gst_amount);
            totalDrAmount += previousData.data.gst_amount;
        }

        await trans.addDebitAccount(
            previousData.modelInstance.AccountNumber,
            totalDrAmount,
        );
        await trans.addCreditAccount(
            previousData.data.credit_account.AccountNumber,
            totalCrAmount,
        );

        console.log(
            'model instance === ',
            previousData.modelInstance.AccountNumber,
        );

        console.log('DR Amount===', totalDrAmount);
        console.log('CR Amount===', totalCrAmount);
        if (totalDrAmount != totalCrAmount) {
            throw new ValidationException({
                Credit: ['CR DR Must be Same'],
            });
        }
        await trans.execute();

        return previousData;
    }
}
