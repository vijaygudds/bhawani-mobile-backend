import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { UserDTO } from 'src/dto/user-token.dto';
import SMAccount from 'src/models/Accounts/SM/SMAccount';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class AfterDepositSMAccountCreateShareWithCertificate extends BaseHook {
    priority = 1;

    constructor(private qnatkControllerService: BhawaniQnatkControllerService) {
        super();
    }

    async execute(
        previousData: AfterHookParams<SMAccount>,
        transaction: Transaction,
    ): Promise<AfterHookParams<any>> {
        // const smAccountInfo: SMAccountDataDTO = {
        console.log('SMAccount member', previousData.modelInstance);
        const shareInfo = {
            deposit_in_account: {
                member: { id: previousData.modelInstance.member_id },
            },
            Amount: previousData.data.Amount,
            status: 'Issued',
            ActiveStatus: true,
        };
        await this.qnatkControllerService.addNew<UserDTO>(
            'Share',
            shareInfo,
            previousData.user,
            transaction,
        );

        return previousData;
    }
}
