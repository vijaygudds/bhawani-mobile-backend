import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { BeforeHookParamsWithFiles } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { FilesService } from 'src/files/files.service';
import Policy from 'src/models/Policy';
@Injectable()
export class CheckExistingPolicyImageOnDocument extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Policy)
        private policyModel: typeof Policy,
        private fileService: FilesService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParamsWithFiles<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParamsWithFiles<any>> {
        // await this._validateData(previousData.data, SMAccountDataDTO);
        console.log('delete previous', previousData.data);
        const policy = await this.policyModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        if (policy.file) {
            await this.fileService.deleteFile(policy.file);
        }

        return previousData;
    }
}
