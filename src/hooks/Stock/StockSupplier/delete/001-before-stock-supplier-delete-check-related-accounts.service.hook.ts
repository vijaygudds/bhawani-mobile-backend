import { Injectable } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { UserDTO } from 'src/dto/user-token.dto';
import StockTransaction from 'src/models/Stock/StockTransaction';

@Injectable()
export class BeforeDeleteStockSupplierCheckPurchaseTransaction extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(StockTransaction)
        private trModel: typeof StockTransaction,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Supplier', previousData.data);
        // throw new Error('this hook is pending ');
        const stockTr = await this.trModel.findAll({
            where: {
                [Op.or]: {
                    from_supplier_id: previousData.data.id,
                    to_supplier_id: previousData.data.id,
                },
            },
            transaction,
        });

        if (stockTr.length > 0) {
            throw new ValidationException({
                id: ['Supplier has already in Stock Transaction Can`t delete'],
            });
        }
        // throw new Error('Member Delete');
        return previousData;
    }
}
