import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { Member } from 'src/models/Member';

@Injectable()
export class SavePhotoImageFileForMemberOnEdit extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Member>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<AfterHookParamsWithFiles<any>> {
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        console.log('previousData.files', previousData.files);
        console.log('previousData.files 0 ', previousData.files[0]);
        console.log('previousData.files 1 ', previousData.files[1]);
        // throw new Error('test');
        const photoFile = previousData.files.find(
            (file) => file.fieldname === 'photo_image',
        );
        if (photoFile) {
            const filePathPhoto = await this.fileService.uploadFile(
                `uploads/Member/Member_${previousData.modelInstance.member_no}`,
                'photo',
                previousData.files[0],
            );
            previousData.modelInstance.photo_image = filePathPhoto;
        }
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
