import { Injectable } from '@nestjs/common';

import { BeforeHookParamsWithFiles } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { Op, Transaction } from 'sequelize';
import { FilesService } from 'src/files/files.service';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Employee from 'src/models/Employee';
import { pathToFileURL } from 'url';
import EmployeeLeaveRequest from 'src/models/EmployeeLeaveRequest';

@Injectable()
export class BeforeUpdateImageRemoveExistingImageOnEmployeeLeaveRequest extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private fileService: FilesService,
        @InjectModel(EmployeeLeaveRequest)
        private leaveModel: typeof EmployeeLeaveRequest,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<EmployeeLeaveRequest>,
        transaction: Transaction,
    ) {
        console.log('previousData', previousData.data);
        // throw new Error('request');
        if (!previousData.files || previousData.files.length == 0)
            return previousData;

        // console.log('previousData', previousData);
        // console.log('previousData.files 1 ', previousData.files[0]);
        // console.log('previousData.files 2 ', previousData.files[1]);
        // throw new Error('test');
        const photoFile = previousData.files.find(
            (file) => file.fieldname === 'leave_doc',
        );
        const profFile = previousData.files.find(
            (file) => file.fieldname === 'leave_proof',
        );
        const emp = await this.leaveModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        console.log('model', emp.id);
        console.log('leave_doc ', photoFile);

        // console.log('previousData.files 1 ', previousData.files[0]);
        if (photoFile) {
            await this.fileService.deleteFile(emp.leave_doc);
        }
        if (profFile) {
            await this.fileService.deleteFile(emp.leave_proof);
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
