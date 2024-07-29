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
        const deposit_record = {
            id: previousData.data.deposit_in_account.id,
            Amount: previousData.data.Amount,
            debit_account: {
                id: previousData.data.debit_account.id,
                AccountNumber: previousData.data.debit_account.AccountNumber,
            },
            narration: previousData.data.narration,
            transaction_reference: previousData.data.transaction_reference,
            transaction_reference_type:
                previousData.data.transaction_reference_type,
        };
        await this.qnatkControllerService.executeAction<UserDTO>(
            'SMAccount',
            'deposit',
            deposit_record,
            previousData.user,
            false,
            transaction,
        );
        return previousData;
    }
}
