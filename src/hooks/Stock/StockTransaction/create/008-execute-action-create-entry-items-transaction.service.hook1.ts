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
import { StockTransactionCreateDTO } from './stock-item-transactions-create.dto';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { ItemStock } from 'src/models/Stock/ItemStock';
import { TRA_PURCHASE_ENTRY_ID } from 'src/dto/constants';

@Injectable()
export class CreateTransactionOnExecuteAction extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        @InjectModel(StockTransaction)
        private stockTransaction: typeof StockTransaction,
        @InjectModel(ItemStock) private itemStock: typeof ItemStock,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<StockTransaction, any, UserDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        if (
            previousData.data.transaction_template_type_id !==
            TRA_PURCHASE_ENTRY_ID
        ) {
            console.log('Prucase Data 008 ===>>>>> ', previousData.data);
            console.log('Prucase Data 008 ===>>>>> ', previousData.user);
            console.log(
                'previousData.user.workingDate ===>>>>> ',
                previousData.user.workingDate,
            );
            throw new Error('Prucase Data Debug ');
            await this.stockTransaction.create(
                {
                    narration: previousData.data.narration,
                    transaction_template_type_id:
                        previousData.data.transaction_template_type_id,
                    from_branch_id: previousData.data.from_branch_id,
                    item_id: previousData.data.item_id,
                    from_container_id: previousData.data.from_container_id,
                    qty: previousData.data.qty,
                    rate: previousData.data.rate,
                    from_container_row_id:
                        previousData.data.from_container_row_id,
                    to_branch_id: previousData.data.to_branch_id,
                    // to_member_id: null,
                    to_container_id: previousData.data.to_container_id,
                    to_container_row_id: previousData.data.to_container_row_id,
                    from_staff_id: previousData.data.from_staff_id,
                    from_agent_id: previousData.data.from_agent_id,
                    from_dealer_id: previousData.data.from_dealer_id,
                    from_supplier_id: previousData.data.from_supplier_id,
                    to_staff_id: previousData.data.to_staff_id,
                    to_agent_id: previousData.data.to_agent_id,
                    to_dealer_id: previousData.data.to_dealer_id,
                    to_supplier_id: previousData.data.to_supplier_id,
                    created_at: previousData.user.workingDate.toString(),
                },
                { transaction },
            );
            const fromWhereCondition: any = {};
            if (previousData.data.from_branch_id) {
                fromWhereCondition.branch_id = previousData.data.from_branch_id;
            }
            if (previousData.data.from_container_id) {
                fromWhereCondition.container_id =
                    previousData.data.from_container_id;
            }
            if (previousData.data.from_container_row_id) {
                fromWhereCondition.container_row_id =
                    previousData.data.from_container_row_id;
            }
            if (previousData.data.from_agent_id) {
                fromWhereCondition.agent_id = previousData.data.from_agent_id;
            }
            if (previousData.data.from_dealer_id) {
                fromWhereCondition.dealer_id = previousData.data.from_dealer_id;
            }
            if (previousData.data.from_staff_id) {
                fromWhereCondition.staff_id = previousData.data.from_staff_id;
            }
            const fromStock = await this.itemStock.findOne({
                where: fromWhereCondition,
                transaction,
            });
            if (
                (previousData.data.from_branch_id ||
                    previousData.data.from_container_id ||
                    previousData.data.from_container_row_id ||
                    previousData.data.from_agent_id ||
                    previousData.data.from_dealer_id ||
                    previousData.data.from_staff_id) &&
                (!fromStock || fromStock.qty < previousData.data.qty)
            ) {
                throw new ValidationException({
                    qty: [
                        `Stock Unavailable to process, Available stock: ${fromStock?.qty}, Requested Stock: ${previousData.data.qty}`,
                    ],
                });
            }
            if (fromStock) {
                fromStock.qty = fromStock.qty - previousData.data.qty;
                await fromStock.save({ transaction });
            }
            const toWhereCondition: any = {};
            if (previousData.data.to_branch_id) {
                toWhereCondition.branch_id = previousData.data.to_branch_id;
            }
            if (previousData.data.to_container_id) {
                toWhereCondition.container_id =
                    previousData.data.to_container_id;
            }
            if (previousData.data.to_container_row_id) {
                toWhereCondition.container_row_id =
                    previousData.data.to_container_row_id;
            }
            if (previousData.data.to_agent_id) {
                toWhereCondition.agent_id = previousData.data.to_agent_id;
            }

            if (previousData.data.to_dealer_id) {
                toWhereCondition.dealer_id = previousData.data.to_dealer_id;
            }
            if (previousData.data.to_staff_id) {
                toWhereCondition.staff_id = previousData.data.to_staff_id;
            }
            if (
                previousData.data.transaction_template_type_id !== 9 &&
                previousData.data.transaction_template_type_id !== 10
            ) {
                const toStock = await this.itemStock.findOne({
                    where: toWhereCondition,
                    transaction,
                });

                if (toStock) {
                    console.log(
                        'IN previousData.data.qty',
                        previousData.data.qty,
                    );
                    console.log('IN toStock', toStock.qty);
                    toStock.qty = toStock.qty + previousData.data.qty;
                    await toStock.save({ transaction });
                } else {
                    console.log(
                        'ELSE previousData.data.qty',
                        previousData.data.qty,
                    );
                    // console.log('ELSE toStock', toStock.qty);
                    await this.itemStock.create(
                        {
                            branch_id: previousData.data.to_branch_id
                                ? previousData.data.to_branch_id
                                : 0,
                            item_id: previousData.data.item_id,
                            container_id: previousData.data.to_container_id
                                ? previousData.data.to_container_id
                                : 0,
                            qty: previousData.data.qty,
                            container_row_id: previousData.data
                                .to_container_row_id
                                ? previousData.data.to_container_row_id
                                : 0,
                            staff_id: previousData.data.to_staff_id
                                ? previousData.data.to_staff_id
                                : 0,
                            agent_id: previousData.data.agent_id
                                ? previousData.data.agent_id
                                : 0,
                            dealer_id: previousData.data.dealer_id
                                ? previousData.data.dealer_id
                                : 0,
                        },
                        { transaction },
                    );
                }
            }
        }
        // throw new Error('vljsdlfdjfdljfdslsj');
        return previousData;
    }
}
