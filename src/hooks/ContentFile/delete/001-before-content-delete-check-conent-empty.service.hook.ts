import { Injectable } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Agent from 'src/models/Agent';
import ContentFile from 'src/models/ContentFile';

@Injectable()
export class BeforeDeleteContentCheckContentParagraphIsEmpty extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(ContentFile)
        private contentModel: typeof ContentFile,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Content Delete', previousData.data);
        const content = await this.contentModel.findAll({
            where: {
                id: previousData.data.id,
                // content: { [Op.ne]: null },
                content: {
                    [Op.and]: [{ [Op.ne]: null }, { [Op.ne]: '' }],
                },
            },
            transaction,
        });

        if (content.length > 0) {
            console.log('content.length', content.length);
            console.log('Content', content);
            throw new ValidationException({
                content: ['Content is not empty'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
