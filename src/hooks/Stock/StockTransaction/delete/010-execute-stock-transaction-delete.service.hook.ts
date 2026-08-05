import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import { ItemStock } from 'src/models/Stock/ItemStock';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';

@Injectable()
export class ExecuteDeleteStockTransactionRecord extends BaseHook {
    priority = 1;
    constructor(@InjectModel(ItemStock) private itemStock: typeof ItemStock) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<any>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('delete previous', previousData.data);
        const qty = Number(previousData.data.qty);
        if (previousData.data.fromContainer) {
            const fromStock = await this.itemStock.findOne({
                where: {
                    item_id: previousData.data.item_id,
                    branch_id: previousData.data.fromBranch?.id,
                    container_id: previousData.data.fromContainer?.id,
                    container_row_id: previousData.data.fromContainerRow?.id,
                },
                transaction,
            });
            if (fromStock) {
                fromStock.qty += qty;
                await fromStock.save({ transaction });
            }
            console.log('from stock ', fromStock);
        }
        if (previousData.data.toContainer) {
            const toStock = await this.itemStock.findOne({
                where: {
                    item_id: previousData.data.item_id,
                    branch_id: previousData.data.toBranch?.id,
                    container_id: previousData.data.toContainer?.id,
                    container_row_id: previousData.data.toContainerRow?.id,
                },
                transaction,
            });
            if (toStock) {
                toStock.qty -= qty;
                await toStock.save({ transaction });
            }
            console.log('to stock ', toStock);
        }
        // throw new Error('delete stock transaction');
        await previousData.modelInstance.destroy({
            transaction,
        });
        return previousData;
    }
}
