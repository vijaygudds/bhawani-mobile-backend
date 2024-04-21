import { Injectable } from '@nestjs/common';
import { AfterHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { PendingLoanAccountCreateDataDTO } from '../../PendingLoanAccount/create/Pending-Loan-account-create.dto';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { UserDTO } from '../../../../dto/user-token.dto';
import { FilesService } from '../../../../files/files.service';

@Injectable()
export class CopyFilesOnLoanAccountCreate extends BaseHook {
    constructor(private filesService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            LoanAccount,
            PendingLoanAccountCreateDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<AfterHookParams<any>> {
        // console.log(
        //     'files',
        //     previousData.data.sig_image,
        //     previousData.data.doc_image,
        // );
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
        // previousData.modelInstance.sig_image = signature;
        // previousData.modelInstance.doc_image = doc_image;
        // await previousData.modelInstance.save({ transaction });
        // await this.filesService.deleteFile(previousData.data.sig_image);
        // await this.filesService.deleteFile(previousData.data.doc_image);
        return previousData;
    }
}
