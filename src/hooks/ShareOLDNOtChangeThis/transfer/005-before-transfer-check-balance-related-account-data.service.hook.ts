import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import { RATE_PER_SHARE, SPACE } from 'src/dto/constants';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Share from 'src/models/Share';
import { SharePurchaseDataDTO } from '../share-create.dto';

@Injectable()
export class CheckMinimumBalanceOfTransferInShareAccountData extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            Share,
            SharePurchaseDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        // if (previousData.data.debit_account.scheme_type != 'SavingAndCurrent') {
        //     return previousData;
        // }
        // const debit_account = await this.accountModel.findOne({
        //     where: {
        //         id: previousData.data.debit_account.id,
        //     },
        //     transaction,
        // });
        console.log('previousData ===>  ', previousData.data.debit_account);
        const from_date = previousData.user.workingDate.addDays(1).toString();
        // const to_date = this.helperService
        //     .dateSystem(previousData.data.to_date)
        //     .addDays(1)
        //     .toString();
        // console.log('debit_account', debit_account);

        const openingTransactionCr = await this.accountTransactionRow.sum(
            'amountCr',
            {
                where: {
                    account_id: previousData.data.debit_account.id,
                    created_at: {
                        [Op.lt]: from_date,
                    },
                },
                transaction,
            },
        );

        console.log('Transaction CR===>', openingTransactionCr);
        const openingTransactionDr = await this.accountTransactionRow.sum(
            'amountDr',
            {
                where: {
                    account_id: previousData.data.debit_account.id,
                    created_at: {
                        [Op.lt]: from_date,
                    },
                },
                transaction,
            },
        );
        console.log('Transaction DR===>', openingTransactionDr);

        // const accountTransactions = await this.accountTransactionRow.findAll({
        //     where: {
        //         account_id: account.id,
        //         created_at: {
        //             [Op.gte]: from_date,
        //             [Op.lt]: to_date + ' 23:59:59',
        //         },
        //     },
        // });
        const openingBalanceCr: number =
            parseFloat(previousData.data.debit_account.OpeningBalanceCr) +
            openingTransactionCr;

        const openingBalanceDr: number =
            parseFloat(previousData.data.debit_account.OpeningBalanceDr) +
            openingTransactionDr;
        const balance: number = openingBalanceCr - openingBalanceDr;
        console.log(
            'deposit CR===>',
            parseFloat(previousData.data.debit_account.OpeningBalanceCr),
        );
        console.log(
            'deposit DR===>',
            parseFloat(previousData.data.debit_account.OpeningBalanceDr),
        );
        console.log('balance===>', balance);
        console.log('previousData.data.Amount ===>', previousData.data.Amount);
        // throw new Error('test');
        if (balance < previousData.data.Amount) {
            throw new ValidationException({
                debit_account: [
                    'Insufficient Balance in' +
                        SPACE +
                        previousData.data.debit_account.AccountNumber +
                        SPACE +
                        'Available Balance is ' +
                        balance,
                ],
            });
        }
        // throw new Error('005');
        // if (balance == previousData.data.Amount) {
        //     throw new ValidationException({
        //         Amount: [
        //             'Cannot transfer all shares, Have to Keep One Minimum' +
        //                 SPACE +
        //                 previousData.data.debit_account.AccountNumber +
        //                 SPACE +
        //                 'Transfer Only ' +
        //                 SPACE +
        //                 (balance - RATE_PER_SHARE),
        //         ],
        //     });
        // }
        // if (balance == previousData.data.Amount) {
        //     const confirmation = confirm(
        //         `Are you sure you want to transfer all shares?
        //         You have to keep at least one minimum.
        //         Previous account number: ${
        //             previousData.data.debit_account.AccountNumber
        //         }
        //         You will transfer only ${balance - RATE_PER_SHARE} shares.`,
        //     );

        //     if (!confirmation) {
        //         throw new ValidationException({
        //             Amount: ['Transfer canceled. Cannot transfer all shares.'],
        //         });
        //     }
        // }
        console.log('Minimum Balance Ok ');
        return previousData;
        // transactions: accountTransactions,
    }
}
