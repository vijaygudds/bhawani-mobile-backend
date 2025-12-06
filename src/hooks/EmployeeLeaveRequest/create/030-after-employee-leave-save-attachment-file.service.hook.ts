import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import EmployeeLeaveRequest from 'src/models/EmployeeLeaveRequest';

@Injectable()
export class SaveAttachmentFileForEmployeeLeaveRequestOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<EmployeeLeaveRequest>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<EmployeeLeaveRequest>> {
        console.log('previousData.files', previousData.files);
        if (!previousData.files || previousData.files.length == 0)
            return previousData;
        // throw new Error('test');
        const photoFilePath = await this.fileService.uploadFile(
            `uploads/EmployeeLeaveRequest_${previousData.modelInstance.id}`,
            'Leave_Application',
            previousData.files[0],
        );
        const proofFilePath = await this.fileService.uploadFile(
            `uploads/EmployeeLeaveRequest_${previousData.modelInstance.id}`,
            'Leave_proof',
            previousData.files[1],
        );

        previousData.modelInstance.leave_doc = photoFilePath;
        previousData.modelInstance.leave_proof = proofFilePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
