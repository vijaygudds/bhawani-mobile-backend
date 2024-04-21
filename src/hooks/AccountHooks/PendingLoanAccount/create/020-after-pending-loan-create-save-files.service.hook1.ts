import { Injectable } from '@nestjs/common';
import {
    AfterHookParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { PendingLoanAccountCreateDataDTO } from './Pending-Loan-account-create.dto';
import { UserDTO } from '../../../../dto/user-token.dto';
import { FilesService } from '../../../../files/files.service';
import PendingLoanAccount from 'src/models/Accounts/Loan/PendingLoanAccount';

@Injectable()
export class CopyFilesOnPendingLoanAccountCreate extends BaseHook {
    constructor(private filesService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            PendingLoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<any>> {
        console.log('previousData.files', previousData.files[0]);
        console.log('previousData.files', previousData.files[1]);
        // console.log(
        //     'files',
        //     previousData.data.sig_image,
        //     previousData.data.doc_image,
        // );
        console.log(
            'previousData.modelInstance.account_type===== ',
            previousData.modelInstance.account_type,
        );
        const signature = await this.filesService.uploadFile(
            `uploads/PendingAccounts/Loan/${previousData.modelInstance.account_type}/Account_${previousData.modelInstance.AccountNumber}`,
            'signature',
            previousData.files[0],
        );
        console.log('Signature Image ===== ', signature);
        const doc_image = await this.filesService.uploadFile(
            `uploads/PendingAccounts/Loan/${previousData.modelInstance.account_type}/Account_${previousData.modelInstance.AccountNumber}`,
            'document',
            previousData.files[1],
        );
        console.log('Doc Image ===== ', doc_image);
        // const signature = await this.filesService.copyFile(
        //     previousData.data.sig_image,
        //     `uploads/Accounts/Loan/${previousData.modelInstance.account_type}/Account_${previousData.modelInstance.AccountNumber}`,
        //     'signature',
        // );

        // const doc_image = await this.filesService.copyFile(
        //     previousData.data.doc_image,
        //     `uploads/Accounts/Loan/${previousData.modelInstance.account_type}/Account_${previousData.modelInstance.AccountNumber}`,
        //     'doc_image',
        // );

        previousData.modelInstance.doc_image = doc_image;
        previousData.modelInstance.sig_image = signature;
        await previousData.modelInstance.save({ transaction });

        // await this.filesService.deleteFile(previousData.data.sig_image);
        // await this.filesService.deleteFile(previousData.data.doc_image);

        return previousData;
    }
}
