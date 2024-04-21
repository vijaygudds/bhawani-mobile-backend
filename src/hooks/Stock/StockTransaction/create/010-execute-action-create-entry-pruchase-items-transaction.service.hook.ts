import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';
import StockTransaction from 'src/models/Stock/StockTransaction';
import { Transaction } from 'sequelize';
import { StockPurchaseTransaction } from './stock-item-transaction-purchase-create.dto';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';

@Injectable()
export class CreatePurchaseTransactionOnExecutePurchaseAction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        // @InjectModel(Transaction)
        // private stockTransaction: typeof Transaction,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<
            StockTransaction,
            StockPurchaseTransaction,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Prucase Data Debug ===>>>>> ', previousData.data);
        console.log('Prucase Data Items ===>>>>> ', previousData.data.items);
        previousData.data = await this.validateData(
            previousData.data,
            StockPurchaseTransaction,
        );
        // throw new Error('sfslkfhlfhs');
        for (const item of previousData.data.items) {
            console.log('Items Data ===>>>>> ', item);
            const transactionData = {
                narration: previousData.data.narration,
                transaction_template_type_id: 2,
                from_branch_id: null,
                item_id: item.item.value,
                from_container_id: null,
                qty: item.qty,
                rate: item.item_amount,
                from_container_row_id: null,
                to_branch_id: previousData.user.branch.id,
                // to_member_id: null,
                to_container_id: previousData.data.to_container_id,
                to_container_row_id: previousData.data.to_container_row_id,
                from_staff_id: 0,
                from_agent_id: 0,
                from_dealer_id: 0,
                from_supplier_id: previousData.data.from_supplier_id,
                to_staff_id: 0,
                to_agent_id: 0,
                to_dealer_id: 0,
                to_supplier_id: 0,
            };
            await this.qnatkControllerService.addNew<UserDTO>(
                'StockTransaction',
                transactionData,
                previousData.user,
                transaction,
            );
        }
        return previousData;
    }
}
