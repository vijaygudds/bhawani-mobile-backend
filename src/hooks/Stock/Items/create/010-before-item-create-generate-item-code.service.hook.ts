import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Items from 'src/models/Stock/Items';
import { Sequelize } from 'sequelize-typescript';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { CreateItemDTO } from './item-create.dto';
import { SPACE } from 'src/dto/constants';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';
@Injectable()
export class ItemCreateGenerateItemCode extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Items) private itemModel: typeof Items,
        private sequelize: Sequelize,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<CreateItemDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<CreateItemDTO>> {
        // console.log('previousData.data items   === ', previousData.data);
        console.log('previousData.data cat   === ', previousData.data.items);
        // throw new Error('previousData.data');
        for (const item of previousData.data.items) {
            if (!item) continue;
            let itemCode: string = '';
            if (item.is_fixed_asset) {
                const lastItemCode = await this.itemModel.findOne({
                    where: {
                        is_fixed_asset: true,
                    },
                    order: [['id', 'DESC']],
                    transaction,
                });
                if (lastItemCode) {
                    const lastCode = lastItemCode.code.replace(/\D/g, '');
                    console.log('lastItemCode', lastCode);
                    const newCode = parseInt(lastCode) + 1; // Increment the code
                    itemCode = 'BCCS' + SPACE + String(newCode); // Convert the new code back to a string
                    console.log('lastItemCode', itemCode);
                } else {
                    // Handle the case where no item is found
                    console.log('else lastItemCode');
                    lastItemCode.code = null;
                }
            }
            // for (const item of previousData.data.items) {
            console.log('Items Data ===>>>>> ', item);
            const itemData = {
                name: item.name,
                code: itemCode,
                description: item.description,
                is_fixed_asset: item.is_fixed_asset,
                is_active: item.is_active,
                category_id: item.category_id,
            };
            await this.itemModel.create(itemData, { transaction });
            // await this.qnatkControllerService.addNew<UserDTO>(
            //     'Items',
            //     itemData,
            //     previousData.user,
            //     transaction,
            // );
        }
        // throw new Error('Invalid');
        return previousData;
    }
}
