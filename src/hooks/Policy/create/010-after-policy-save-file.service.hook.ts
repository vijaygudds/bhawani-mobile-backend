import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import Policy from 'src/models/Policy';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { PolicyDataDTO } from '../policy-create.dto';

@Injectable()
export class SaveFilesAfterCreatePolicy extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Policy, PolicyDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<Policy, PolicyDataDTO>> {
        console.log('previousData.data', previousData.data);
        console.log('previousData.files', previousData.files);
        if (previousData.files === undefined) return previousData;
        // const fileName = previousData.files[0].originalname
        //     .split('.')
        //     .slice(0, -1)
        //     .join('.');
        const filePath = await this.fileService.uploadFile(
            `uploads/Policy/`,
            previousData.data.policy_type,
            previousData.files[0],
        );
        console.log('files Path', filePath);
        // throw new Error(`Upload`);
        previousData.modelInstance.file = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
