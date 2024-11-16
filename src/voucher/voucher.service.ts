import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import sequelize, { Op, Transaction } from 'sequelize';
import Branch from 'src/models/Branch';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class VoucherService {
    constructor(
        @InjectModel(Branch)
        private branchModel: typeof Branch,
        @InjectModel(AccountTransaction)
        private accountTransactionModel: typeof AccountTransaction,
        private sequelize: Sequelize,
    ) {}

    async getNextVoucherNumber(
        branchId: number,
        transactionDate: string,
        originalTransaction: Transaction,
    ): Promise<number> {
        // Start a new transaction for voucher number generation
        const transaction = await this.sequelize.transaction({
            isolationLevel: sequelize.Transaction.ISOLATION_LEVELS.SERIALIZABLE,
        });

        const isPreviousDate =
            this.isTransactionInPreviousDate(transactionDate);

        console.log('isPreviousDate => ', isPreviousDate);

        try {
            const nextNumber = await this.getCurrentVoucherNumber(
                branchId,
                transaction,
                originalTransaction,
                isPreviousDate ? transactionDate : undefined,
            );
            const nextNextNumber = nextNumber + (isPreviousDate ? 0.01 : 1);

            // Update the next voucher number in the database
            if (!isPreviousDate) {
                await this.updateVoucherNumber(
                    branchId,
                    nextNextNumber,
                    transaction,
                );
            }

            await transaction.commit();
            return isPreviousDate ? nextNextNumber : nextNumber;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    private async getCurrentVoucherNumber(
        branchId: number,
        transaction: Transaction,
        originalTransaction: Transaction,
        transactionDate?: string,
    ): Promise<number> {
        if (transactionDate) {
            const parsedTransactionDate = new MyDate(
                transactionDate,
            ).toString();
            const maxVoucherTransaction =
                await this.accountTransactionModel.findOne({
                    where: {
                        branch_id: branchId,
                        created_at: {
                            [Op.gte]: parsedTransactionDate + ' 00:00:00',
                            [Op.lt]: parsedTransactionDate + ' 23:59:59',
                        },
                    },
                    attributes: [
                        [
                            sequelize.fn('MAX', sequelize.col('voucher_no')),
                            'max_voucher_no',
                        ],
                    ],
                    raw: true,
                    transaction: originalTransaction,
                });

            if (
                maxVoucherTransaction &&
                maxVoucherTransaction['max_voucher_no'] !== null
            ) {
                return parseFloat(
                    maxVoucherTransaction['max_voucher_no'],
                ) as number;
            } else {
                return 1;
            }
        }
        // Fetch the current voucher number from the database
        const voucherNumber = await this.branchModel.findOne({
            where: { id: branchId },
            transaction,
            lock: transaction.LOCK.UPDATE,
        });

        return voucherNumber ? voucherNumber.next_voucher_no : 1;
    }

    private async updateVoucherNumber(
        branchId: number,
        nextNumber: number,
        transaction: Transaction,
    ): Promise<void> {
        // Update the next voucher number in the database
        await this.branchModel.update(
            { next_voucher_no: nextNumber },
            { where: { id: branchId }, transaction },
        );
    }

    private isTransactionInPreviousDate(transactionDate: string): boolean {
        // Get current date in IST
        const now = new Date();
        // const istDate = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
        const istDate = new Date(now.getTime());

        // Set time to midnight for comparison
        istDate.setHours(0, 0, 0, 0);

        // Parse the transaction date and set time to midnight
        const parsedTransactionDate = new Date(transactionDate);
        parsedTransactionDate.setHours(0, 0, 0, 0);

        // Compare dates
        return parsedTransactionDate < istDate;
    }
}
