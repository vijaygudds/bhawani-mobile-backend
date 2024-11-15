import { Injectable } from '@nestjs/common';
import { AfterHookParams, BeforeHookParams } from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from '../../../../dto/user-token.dto';
import { TransactionService } from 'src/transaction/transaction.service';
import { AccountService } from 'src/account/account.service';
import StockTransaction from 'src/models/Stock/StockTransaction';
import { Transaction } from 'sequelize';
import { BhawaniQnatkControllerService } from '../../../../bhawani-qnatk-controller.service';
import { InjectModel } from '@nestjs/sequelize';
import { ItemStock } from 'src/models/Stock/ItemStock';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { StockTransactionDTO } from './stock-transaction.dto';
import { TRA_PURCHASE_ENTRY_ID } from 'src/dto/constants';
import { Console } from 'console';

// Define transaction types and their properties
const TRANSACTION_TYPES = {
    1: {
        name: 'OPENING',
        updateFromStock: false,
        updateToStock: true,
        trackSource: false,
        trackDestination: true,
    },
    2: {
        name: 'PURCHASE',
        updateFromStock: false,
        updateToStock: true,
        trackSource: true,
        trackDestination: true,
    },
    3: {
        name: 'PURCHASE_RETURN',
        updateFromStock: true,
        updateToStock: true,
        trackSource: true,
        trackDestination: true,
    },
    4: {
        name: 'INTERNAL_MOVE',
        updateFromStock: true,
        updateToStock: true,
        trackSource: true,
        trackDestination: true,
    },
    5: {
        name: 'BRANCH_TRANSFER',
        updateFromStock: true,
        updateToStock: true,
        trackSource: true,
        trackDestination: true,
    },
    6: {
        name: 'ISSUE',
        updateFromStock: true,
        updateToStock: true,
        trackSource: true,
        trackDestination: true,
    },
    7: {
        name: 'CONSUME',
        updateFromStock: true,
        updateToStock: false,
        trackSource: true,
        trackDestination: true,
    },
    8: {
        name: 'SUBMIT',
        updateFromStock: true,
        updateToStock: true,
        trackSource: true,
        trackDestination: true,
    },
    9: {
        name: 'USED_SUBMIT',
        updateFromStock: true,
        updateToStock: false,
        trackSource: true,
        trackDestination: true,
    },
    10: {
        name: 'DEAD_SUBMIT',
        updateFromStock: true,
        updateToStock: false,
        trackSource: true,
        trackDestination: true,
    },
    11: {
        name: 'SYSTEM_ADJUSTMENT',
        updateFromStock: true,
        updateToStock: true,
        trackSource: false,
        trackDestination: false,
    },
};

@Injectable()
export class UnifiedStockTransactionHook extends BaseHook {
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
        previousData: AfterHookParams<
            StockTransaction,
            StockTransactionDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        if (
            previousData.data.transaction_template_type_id ===
            TRA_PURCHASE_ENTRY_ID
        ) {
            return previousData;
        }
        const transactionType =
            TRANSACTION_TYPES[previousData.data.transaction_template_type_id];
        console.log('Stock transactionType', previousData.data);
        // throw new Error('vskljdl');
        if (!transactionType) {
            throw new ValidationException({
                transaction_type: ['Invalid transaction type'],
            });
        }

        // Create stock transaction
        await this.createStockTransaction(
            previousData,
            transactionType,
            transaction,
        );

        // Update 'from' stock if applicable
        if (transactionType.updateFromStock) {
            await this.updateFromStock(previousData, transaction);
        }

        // Update 'to' stock if applicable
        if (transactionType.updateToStock) {
            await this.updateToStock(previousData, transaction);
        }

        return previousData;
    }

    private async createStockTransaction(
        previousData: AfterHookParams<StockTransaction, any, UserDTO>,
        transactionType: any,
        transaction: Transaction,
    ) {
        const transactionData: any = {
            narration: previousData.data.narration,
            transaction_template_type_id:
                previousData.data.transaction_template_type_id,
            item_id: previousData.data.item_id,
            qty: previousData.data.qty,
            rate: previousData.data.rate,
            created_at: previousData.user.workingDate.toString(false),
        };
        // console.log('previousData.data', previousData.data);
        console.log('transactionData', transactionData);
        // throw new Error('transactionData');
        // Include source information if we're tracking the source
        if (transactionType.trackSource) {
            Object.assign(transactionData, {
                from_branch_id: previousData.data.from_branch_id,
                from_container_id: previousData.data.from_container_id,
                from_container_row_id: previousData.data.from_container_row_id,
                from_staff_id: previousData.data.from_staff_id,
                from_agent_id: previousData.data.from_agent_id,
                from_dealer_id: previousData.data.from_dealer_id,
                from_supplier_id: previousData.data.from_supplier_id,
            });
        }

        // Include destination information if we're tracking the destination
        if (transactionType.trackDestination) {
            Object.assign(transactionData, {
                to_branch_id: previousData.data.to_branch_id,
                to_container_id: previousData.data.to_container_id,
                to_container_row_id: previousData.data.to_container_row_id,
                to_staff_id: previousData.data.to_staff_id,
                to_agent_id: previousData.data.to_agent_id,
                to_dealer_id: previousData.data.to_dealer_id,
                to_supplier_id: previousData.data.to_supplier_id,
            });
        }

        await this.stockTransaction.create(transactionData, { transaction });
    }

    private async updateFromStock(
        previousData: AfterHookParams<StockTransaction, any, UserDTO>,
        transaction: Transaction,
    ) {
        const fromWhereCondition = this.buildWhereCondition(
            previousData.data,
            'from',
        );
        const fromStock = await this.itemStock.findOne({
            where: fromWhereCondition,
            transaction,
        });

        if (!fromStock || fromStock.qty < previousData.data.qty) {
            throw new ValidationException({
                qty: [
                    `Stock Unavailable to process, Available stock: ${fromStock?.qty}, Requested Stock: ${previousData.data.qty}`,
                ],
            });
        }

        fromStock.qty -= previousData.data.qty;
        await fromStock.save({ transaction });
    }

    private async updateToStock(
        previousData: AfterHookParams<StockTransaction, any, UserDTO>,
        transaction: Transaction,
    ) {
        const toWhereCondition = this.buildWhereCondition(
            previousData.data,
            'to',
        );
        const toStock = await this.itemStock.findOne({
            where: toWhereCondition,
            transaction,
        });

        if (toStock) {
            toStock.qty += previousData.data.qty;
            await toStock.save({ transaction });
        } else {
            await this.itemStock.create(
                {
                    ...toWhereCondition,
                    qty: previousData.data.qty,
                },
                { transaction },
            );
        }
    }

    private buildWhereCondition(data: any, prefix: 'from' | 'to') {
        const condition: any = {};
        if (data[`${prefix}_branch_id`])
            condition.branch_id = data[`${prefix}_branch_id`];
        if (data[`${prefix}_container_id`])
            condition.container_id = data[`${prefix}_container_id`];
        if (data[`${prefix}_container_row_id`])
            condition.container_row_id = data[`${prefix}_container_row_id`];
        if (data[`${prefix}_agent_id`])
            condition.agent_id = data[`${prefix}_agent_id`];
        if (data[`${prefix}_dealer_id`])
            condition.dealer_id = data[`${prefix}_dealer_id`];
        if (data[`${prefix}_staff_id`])
            condition.staff_id = data[`${prefix}_staff_id`];
        if (data.item_id) condition.item_id = data.item_id;
        return condition;
    }
}
