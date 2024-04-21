import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { CircularDataDTO } from '../circular-create.dto';
import Circular from 'src/models/Circular';

@Injectable()
export class SaveFilesAfterCreateCircular extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Circular, CircularDataDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<Circular, CircularDataDTO>> {
        console.log('previousData.data', previousData.data);
        console.log('previousData.files', previousData.files);
        if (previousData.files === undefined) return previousData;
        // const fileName = previousData.files[0].originalname
        //     .split('.')
        //     .slice(0, -1)
        //     .join('.');
        const filePath = await this.fileService.uploadFile(
            `uploads/Circular/`,
            previousData.data.name,
            previousData.files[0],
        );
        console.log('files Path', filePath);
        // throw new Error(`Upload`);
        previousData.modelInstance.file = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
