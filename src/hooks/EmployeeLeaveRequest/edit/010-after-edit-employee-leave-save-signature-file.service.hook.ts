import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import Employee from 'src/models/Employee';
import { FilesService } from 'src/files/files.service';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import EmployeeLeaveRequest from 'src/models/EmployeeLeaveRequest';

@Injectable()
export class SaveSignatureAndPhotoImageFileForEmployeeLeaveRequestOnEdit extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<EmployeeLeaveRequest>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        console.log('previousData.files', previousData.files);
        console.log('previousData.files 1 ', previousData.files[0]);
        console.log('previousData.files 2 ', previousData.files[1]);
        // throw new Error('test');
        const photoFile = previousData.files.find(
            (file) => file.fieldname === 'leave_doc',
        );
        const proofFile = previousData.files.find(
            (file) => file.fieldname === 'leave_proof',
        );
        if (photoFile) {
            const photoFilePath = await this.fileService.uploadFile(
                `uploads/EmployeeLeaveRequest_${previousData.modelInstance.id}`,
                'Leave_Application',
                photoFile,
            );
            previousData.modelInstance.leave_doc = photoFilePath;
        }
        if (proofFile) {
            const proofFilePath = await this.fileService.uploadFile(
                `uploads/EmployeeLeaveRequest_${previousData.modelInstance.id}`,
                'Leave_proof',
                proofFile,
            );
            previousData.modelInstance.leave_proof = proofFilePath;
        }

        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
