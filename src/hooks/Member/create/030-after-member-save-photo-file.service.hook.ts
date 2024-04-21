import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { Member } from 'src/models/Member';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { CreateMemberDTO } from './member-create.dto';
import { AfterHookParamsWithFiles } from 'src/qnatk/src';

@Injectable()
export class SavePhotpFileForMemberOnCreate extends BaseHook {
    priority = 3;

    constructor(private fileService: FilesService) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Member, CreateMemberDTO>,
        transaction: Transaction,
    ): Promise<AfterHookParamsWithFiles<Member, CreateMemberDTO>> {
        console.log('previousData.files', previousData.files);

        const filePath = await this.fileService.uploadFile(
            `uploads/Member/Member_${previousData.modelInstance.member_no}`,
            'photo',
            previousData.files[0],
        );
        console.log('files Path', filePath);
        // throw new Error(`Upload`);
        previousData.modelInstance.photo_image = filePath;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
