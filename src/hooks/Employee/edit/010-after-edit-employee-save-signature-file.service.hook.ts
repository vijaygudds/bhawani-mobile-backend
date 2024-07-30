import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import Employee from 'src/models/Employee';
import { FilesService } from 'src/files/files.service';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class SaveSignatureAndPhotoImageFileForEmployeeOnEdit extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Employee>,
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
        const photoFilePath = await this.fileService.uploadFile(
            `uploads/Employee_${previousData.modelInstance.emp_code}`,
            'photo',
            previousData.files[0],
        );
        const signatureFilePath = await this.fileService.uploadFile(
            `uploads/Employee_${previousData.modelInstance.emp_code}`,
            'signature',
            previousData.files[1],
        );

        previousData.modelInstance.employee_image_photo = photoFilePath;
        previousData.modelInstance.employee_image_signature = signatureFilePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
