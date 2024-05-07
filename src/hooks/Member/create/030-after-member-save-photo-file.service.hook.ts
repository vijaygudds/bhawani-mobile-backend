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

        const filePathPhoto = await this.fileService.uploadFile(
            `uploads/Member/Member_${previousData.modelInstance.member_no}`,
            'photo',
            previousData.files[0],
        );
        const filePathSignature = await this.fileService.uploadFile(
            `uploads/Member/Member_${previousData.modelInstance.member_no}`,
            'Signature',
            previousData.files[1],
        );
        console.log('files Path', filePathPhoto);
        // throw new Error(`Upload`);
        previousData.modelInstance.doc_image = filePathPhoto;
        previousData.modelInstance.photo_image = filePathSignature;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
