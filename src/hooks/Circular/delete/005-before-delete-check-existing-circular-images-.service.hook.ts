import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import { BeforeHookParamsWithFiles } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { FilesService } from 'src/files/files.service';
import Policy from 'src/models/Policy';
import Circular from 'src/models/Circular';
@Injectable()
export class CheckExistingCircularImageOnDocument extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Circular)
        private circularModel: typeof Circular,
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
        const circular = await this.circularModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        if (circular.file) {
            await this.fileService.deleteFile(circular.file);
        }

        return previousData;
    }
}
