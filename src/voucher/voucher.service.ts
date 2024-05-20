import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import sequelize, { Transaction } from 'sequelize';
import Branch from 'src/models/Branch';

@Injectable()
export class VoucherService {
    constructor(
        @InjectModel(Branch)
        private branchModel: typeof Branch,
        private sequelize: Sequelize,
    ) {}

    async getNextVoucherNumber(branchId: number): Promise<number> {
        // Start a new transaction for voucher number generation
        const transaction = await this.sequelize.transaction({
            isolationLevel: sequelize.Transaction.ISOLATION_LEVELS.SERIALIZABLE,
        });

        try {
            const nextNumber = await this.getCurrentVoucherNumber(
                branchId,
                transaction,
            );
            const nextNextNumber = nextNumber + 1;

            // Update the next voucher number in the database
            await this.updateVoucherNumber(
                branchId,
                nextNextNumber,
                transaction,
            );

            await transaction.commit();
            return nextNumber;
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    }

    private async getCurrentVoucherNumber(
        branchId: number,
        transaction: Transaction,
    ): Promise<number> {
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
}
