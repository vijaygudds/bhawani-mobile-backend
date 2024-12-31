import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import Share from 'src/models/Share';
import { AfterHookParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { SharePurchaseDataDTO } from '../share-create.dto';
import { ShareService } from 'src/share/share.service';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { UserDTO } from 'src/dto/user-token.dto';
import { InjectModel } from '@nestjs/sequelize';
import {
    BUYBACK_LOCKING_MONTHS,
    TRANSFER_LOCKING_MONTHS,
} from 'src/dto/constants';
import ShareHistory from 'src/models/ShareHistory';
import { share } from 'rxjs';

@Injectable()
export class AfterCheckISTransferableThenCreateShareAndCertificates extends BaseHook {
    priority = 3;

    constructor(
        private shareService: ShareService,
        private qnatkControllerService: BhawaniQnatkControllerService,
        @InjectModel(Share)
        private shareModel: typeof Share,
        @InjectModel(ShareHistory)
        private shareHistoryModel: typeof ShareHistory,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Share, SharePurchaseDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParams<Share, SharePurchaseDataDTO>> {
        // if (previousData.data.isTransferable === true) return previousData;
        console.log('Executing', previousData);
        const numberOfShares = await this.shareService.convertAmountToNumber(
            previousData.data.Amount,
        );
        console.log('numberOfShares ====> ', numberOfShares);
        for (let i = 1; i <= numberOfShares; i++) {
            console.log('before share no ', i);
            const shareData = await this.shareModel.create({
                share_certificate_id: previousData.data.shareCertificate,
                current_member_id:
                    previousData.data.deposit_in_account.member.id,
                no: (await this.shareService.getLastShareNo()) + 1, // Increment share number using loop counter
                buyback_locking_months: BUYBACK_LOCKING_MONTHS,
                transfer_locking_months: TRANSFER_LOCKING_MONTHS,
                status: 'Issued',
                ActiveStatus: true,
                transaction,
            });
            console.log('after I  ', i);
            console.log(
                'last share no   ',
                await this.shareService.getLastShareNo(),
            );
            console.log('after share no ', shareData.no);
            console.log('after Insert===>', shareData);
            await this.shareHistoryModel.create(
                {
                    member_id: previousData.data.deposit_in_account.member.id,
                    share_id: shareData.id,
                    from_date: new Date(),
                    share_certificate_id: shareData.share_certificate_id,
                },
                { transaction },
            );
        }
        // const deposit_record = {
        //     id: previousData.data.deposit_in_account.id,
        //     Amount: previousData.data.Amount,
        //     debit_account: {
        //         id: previousData.data.debit_account.id,
        //         AccountNumber: previousData.data.debit_account.AccountNumber,
        //     },
        //     narration: previousData.data.narration,
        // };
        // await this.qnatkControllerService.executeAction<UserDTO>(
        //     'SMAccount',
        //     'deposit',
        //     deposit_record,
        //     previousData.user,
        //     false,
        //     transaction,
        // );

        return previousData;
    }
}
