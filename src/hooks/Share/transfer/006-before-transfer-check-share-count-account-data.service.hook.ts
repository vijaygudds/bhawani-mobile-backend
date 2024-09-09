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
import { ShareService } from 'src/share/share.service';

@Injectable()
export class CheckShareCountOfTransferInShareAccountData extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        private shareService: ShareService,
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
        console.log('previousData ===>  ', previousData.data);
        console.log(
            'current member ===>  ',
            previousData.data.debit_account.member,
        );
        // const getCertificate =
        //     await this.shareService.getMemberShareCertificates(
        //         previousData.data.debit_account.member.id,
        //     );
        // console.log('getCertificate ===>  ', getCertificate);
        const totalShare = await this.shareService.getTotalShareCount(
            previousData.data.Amount,
            previousData.data.debit_account.member.id,
            transaction,
        );
        const trasferShare = await this.shareService.convertAmountToNumber(
            previousData.data.Amount,
        );

        console.log('total ===>  ', totalShare);
        console.log('transfer Share ===>  ', trasferShare);
        if (trasferShare > totalShare) {
            throw new ValidationException({
                debit_account: [
                    'Insufficient Share in' +
                        SPACE +
                        previousData.data.debit_account.AccountNumber +
                        SPACE +
                        'Available Share is ' +
                        totalShare,
                ],
            });
        }
        // console.log('ckhskhdfkdh xcvxvjl', totalShare);
        // console.log('ckhskhdfkdh', totalShare - RATE_PER_SHARE);
        // if (trasferShare == totalShare) {
        //     throw new ValidationException({
        //         debit_account: [
        //             'Cannot Transfer All Share ' +
        //                 SPACE +
        //                 previousData.data.debit_account.AccountNumber +
        //                 SPACE +
        //                 'You Can Transfer Only' +
        //                 SPACE +
        //                 (totalShare -
        //                     (await this.shareService.convertAmountToNumber(
        //                         RATE_PER_SHARE,
        //                     )) +
        //                     SPACE +
        //                     'Share'),
        //         ],
        //     });
        // }
        console.log('Count Share Ok ');
        throw new Error('006 ');
        return previousData;
        // transactions: accountTransactions,
    }
}
