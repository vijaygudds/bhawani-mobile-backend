import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import Share from 'src/models/Share';
import { BeforeHookParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { SharePurchaseDataDTO } from '../share-create.dto';
import ShareCertificate from 'src/models/ShareCertificate';
import { ShareService } from 'src/share/share.service';
import { InjectModel } from '@nestjs/sequelize';

@Injectable()
export class GenerateShareCertificateAndValidateDataBeforePurchaseShare extends BaseHook {
    priority = 3;

    constructor(
        private shareService: ShareService,
        @InjectModel(ShareCertificate)
        private shareCertificateModel: typeof ShareCertificate,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('before validate ==> ', previousData);
        // throw new Error('after validate. data');
        previousData.data.shareCertificate =
            await this.shareService.generateNextShareCertificate(
                previousData.data.deposit_in_account.member.id,
                previousData.user,
                transaction,
            );
        previousData.data = await this._validateData(
            previousData.data,
            SharePurchaseDataDTO,
        );
        console.log('after validate  data==> ', previousData.data);
        return previousData;
    }
}
