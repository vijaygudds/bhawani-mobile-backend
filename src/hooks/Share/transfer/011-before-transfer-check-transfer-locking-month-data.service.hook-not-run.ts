import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import {
    RATE_PER_SHARE,
    SPACE,
    TRANSFER_LOCKING_MONTHS,
} from 'src/dto/constants';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Share from 'src/models/Share';
import { SharePurchaseDataDTO } from '../share-create.dto';
import { ShareService } from 'src/share/share.service';
import { MyDate } from 'src/helper/my-date';
import ShareCertificate from 'src/models/ShareCertificate';

@Injectable()
export class BeforeTransferShareCheckTransferLockingMonthOnShareTransfer extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(ShareCertificate)
        private shareCertificateModel: typeof ShareCertificate,
        @InjectModel(Share)
        private shareModel: typeof Share,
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
        console.log('previousData ===>  ', previousData.data);
        console.log(
            'current member ===>  ',
            previousData.data.debit_account.member,
        );
        // const totalShare = await this.shareService.getTotalShareCount(
        //     previousData.data.Amount,
        //     previousData.data.debit_account.member.id,
        //     transaction,
        // );
        const transferShare = await this.shareService.convertAmountToNumber(
            previousData.data.Amount,
        );
        // const todayDate = new MyDate(previousData.user.workingDate.toString());
        // const transferLockingMonth = TRANSFER_LOCKING_MONTHS;

        const getCertificate = await this.shareService.getShareCertificate(
            previousData.data.debit_account.member.id,
            transaction,
        );
        console.log('getCertificate ===>  ', getCertificate);
        // let monthsTotal = 0;
        let totalShareCount = 0;
        for (const ID of getCertificate) {
            const certificate = await this.shareCertificateModel.findOne({
                where: { id: ID },
                transaction,
            });
            // const created_myDate = new MyDate(new Date(certificate.created_at));
            // const monthsTotal = todayDate.monthsDifference(
            //     created_myDate.getDate(),
            // );
            const totalShareForCertificate =
                await this.shareService.getShareForCertificate(
                    certificate.id,
                    transaction,
                );
            console.log(
                'check before totalShareForCertificate ',
                ID + SPACE + totalShareForCertificate,
            );
            console.log('Certificate ID:', certificate.id);
            console.log(
                'Total Share Count for Certificate:',
                totalShareForCertificate,
            );
            console.log('Total Share Count before:', totalShareCount);

            totalShareCount += totalShareForCertificate;

            console.log('Updated Total Share Count after :', totalShareCount);

            // Check if the total share count matches the transfer share count
            if (totalShareCount === transferShare) {
                console.log('Total Share Count Matches Transfer Share Count');
                break; // If yes, break the loop
            }
            if (totalShareCount > transferShare) {
                console.log('is grather ', totalShareCount - transferShare);
            }
        }

        // Check if transferShare is less than or equal to totalShare
        // if (transferShare <= totalShareForCertificate) {
        // }
        // if (transferLockingMonth > monthsTotal) {
        //     throw new ValidationException({
        //         debit_account: [
        //             'Cannot Transfer ' +
        //                 SPACE +
        //                 previousData.data.debit_account.AccountNumber +
        //                 SPACE +
        //                 'You Transfer Share After ' +
        //                 SPACE +
        //                 transferLockingMonth +
        //                 SPACE +
        //                 'Remaining Month is  ' +
        //                 (transferLockingMonth - monthsTotal),
        //         ],
        //     });
        // }
        // }
        // previousData.data.isTransferable = true;
        // console.log('check Transferable Ok ');
        console.log('Final Total Share Count:', totalShareCount);
        console.log('Transfer Share Count:', transferShare);
        console.log('check Transferable Ok ');
        return previousData;
    }
}
