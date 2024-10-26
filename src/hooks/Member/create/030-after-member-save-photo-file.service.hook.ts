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

        const photoFile = previousData.files.find(
            (file) => file.fieldname === 'photo_image',
        );
        const signatureFile = previousData.files.find(
            (file) => file.fieldname === 'signature_file',
        );
        const filePathPhoto = await this.fileService.uploadFile(
            `uploads/Member/Member_${previousData.modelInstance.member_no}`,
            'photo',
            photoFile,
        );
        const filePathSignature = await this.fileService.uploadFile(
            `uploads/Member/Member_${previousData.modelInstance.member_no}`,
            'Signature',
            signatureFile,
        );
        console.log('files Path', filePathPhoto);
        // throw new Error(`Upload`);
        previousData.modelInstance.photo_image = filePathPhoto;
        previousData.modelInstance.doc_image = filePathSignature;
        await previousData.modelInstance.save({ transaction });

        return previousData;
    }
}
