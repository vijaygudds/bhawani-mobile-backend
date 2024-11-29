import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { Op, Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Employee from 'src/models/Employee';
import { pathToFileURL } from 'url';

@Injectable()
export class BeforeUpdateImageRemoveExistingImageOnEmployee extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private fileService: FilesService,
        @InjectModel(Employee)
        private empModel: typeof Employee,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<Employee>,
        transaction: Transaction,
    ) {
        console.log('previousData', previousData.data.id);
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        // console.log('previousData', previousData);
        // console.log('previousData.files 1 ', previousData.files[0]);
        // console.log('previousData.files 2 ', previousData.files[1]);
        // throw new Error('test');
        const photoFile = previousData.files.find(
            (file) => file.fieldname === 'employee_image_photo',
        );
        const signatureFile = previousData.files.find(
            (file) => file.fieldname === 'employee_image_signature',
        );
        const emp = await this.empModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        console.log('model', emp.id);
        console.log('employee_image_photo ', photoFile);
        console.log('employee_image_signature ', signatureFile);

        // console.log('previousData.files 1 ', previousData.files[0]);
        if (photoFile) {
            await this.fileService.deleteFile(emp.employee_image_photo);
        }
        if (signatureFile) {
            await this.fileService.deleteFile(emp.employee_image_signature);
        }

        // await this.fileService.deleteFile(member.photo_image);
        // const filePath = await this.fileService.uploadFile(
        //     `uploads/Accounts/DDS/Account_${previousData.data.AccountNumber}`,
        //     'image',
        //     previousData.files[0],
        // );
        // throw new Error('Invalid');
        return previousData;
        // transactions: accountTransactions,
    }
}
