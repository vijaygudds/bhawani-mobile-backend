import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteWithFilesParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { InjectModel } from '@nestjs/sequelize';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { Op } from 'sequelize';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { UserDTO } from 'src/dto/user-token.dto';

// Penalty ke dono possible memorandum_type values
const PENALTY_MEMORANDUM_TYPES = [
    'PenalInterestAmountDebit',
    'PenalInterestAmountReceived',
];

// memorandum_type -> transaction_type label mapping
// (agar label config se aata hai toh yahan replace kar dena)
// const PENALTY_TYPE_LABEL_MAP: Record<string, string> = {
//     PenaltyAccountAmountDeposit: 'Penalty Account Amount Deposit',
//     PenaltyAmountReceived: 'Penalty Amount Received',
// };

@Injectable()
export class AfterForClosedAccountSubmitPenaltyDueAmount extends BaseHook {
    // GST hook se pehle chalna hai
    priority = 0;

    constructor(
        private sequelize: Sequelize,
        @InjectModel(MemorandumTransactionRow)
        private gstTransactionModelRow: typeof MemorandumTransactionRow,
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteWithFilesParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteWithFilesParams<LoanAccount>> {
        let gstDue = Number(previousData.data.memorandumPenalty ?? 0);
        console.log('penalty hook - incoming gst due', gstDue);
        if (gstDue <= 0) {
            return previousData;
        }

        // throw new Error('test');
        // Sirf Penalty type ki Cr rows (total credit jo penalty types se related hai)
        const gstRowCr = await this.gstTransactionModelRow.findAll({
            include: [
                {
                    model: MemorandumTransaction,
                    as: 'memorandumTransaction',
                    attributes: ['memorandum_type'],
                    where: {
                        memorandum_type: { [Op.in]: PENALTY_MEMORANDUM_TYPES },
                    },
                },
            ],
            where: {
                account_id: previousData.modelInstance.id,
                amountCr: { [Op.gt]: 0 },
            },
            order: [['id', 'ASC']],
            transaction,
        });

        const totalCr = gstRowCr.reduce(
            (sum, row) => sum + Number(row.amountCr),
            0,
        );
        // Penalty ke dono types ki Dr rows (PenaltyAccountAmountDeposit + PenaltyAmountReceived)
        const penaltyDrRows = await this.gstTransactionModelRow.findAll({
            include: [
                {
                    model: MemorandumTransaction,
                    as: 'memorandumTransaction',
                    attributes: ['memorandum_type'],
                    where: {
                        memorandum_type: { [Op.in]: PENALTY_MEMORANDUM_TYPES },
                    },
                },
            ],
            where: {
                account_id: previousData.modelInstance.id,
                amountDr: { [Op.gt]: 0 },
            },
            order: [['id', 'ASC']],
            transaction,
        });

        let crBalance = totalCr;

        console.log('total cr', totalCr);
        console.log('penaltyDrRows', penaltyDrRows);
        // for (const row of penaltyDrRows) {
        //     if (gstDue <= 0) break;

        //     const drAmount = Number(row.amountDr);
        //     console.log('drAmount', drAmount);
        //     const memoType = row.memorandumTransaction?.memorandum_type;
        //     let remainingDr: number;
        //     // console.log('memo type', memoType);
        //     // console.log(
        //     //     'trnsaction_type',
        //     //     PENALTY_TYPE_LABEL_MAP[memoType] ?? memoType,
        //     // );
        //     // throw new Error('in loop');
        //     if (crBalance >= drAmount) {
        //         crBalance -= drAmount;
        //         continue; // ye row pehle se hi settled hai, deposit ki zaroorat nahi
        //     } else if (crBalance > 0) {
        //         remainingDr = drAmount - crBalance;
        //         crBalance = 0;
        //     } else {
        //         remainingDr = drAmount;
        //     }

        //     console.log('remainingDr', remainingDr);
        //     const adjustedAmount = gstDue >= remainingDr ? remainingDr : gstDue;
        //     gstDue -= adjustedAmount;

        //     console.log('Posting Penalty Data:', {
        //         memorandum_type: memoType,
        //         Amount: adjustedAmount,
        //     });

        //     const penaltyData = {
        //         ...previousData.data,
        //         memorandum_type: memoType,
        //         transaction_type: 'PenalInterestAmountReceived',
        //         Amount: adjustedAmount,
        //         gstEntry: 1,
        //         memoPenalty: 1,
        //         TransferMode: 0,
        //     };
        //     previousData.data.memorandumPenalty = adjustedAmount;
        //     console.log(
        //         'previousData.data.memorandumPenalty',
        //         previousData.data.memorandumPenalty,
        //     );
        //     if (adjustedAmount > 0) {
        //         // throw new Error('previousData.data.memorandumPenalty in ');
        //         await this.bhawaniQnatkControllerService.executeAction<UserDTO>(
        //             'LoanAccount',
        //             'deposit',
        //             penaltyData,
        //             previousData.user,
        //             false,
        //             transaction,
        //         );
        //     }
        // }
        // // throw new Error('previousData.data.memorandumPenalty');

        // previousData.data.memoPenalty = 0;
        const allocations: { memorandum_type: string; amount: number }[] = [];

        for (const row of penaltyDrRows) {
            if (gstDue <= 0) break;

            const drAmount = Number(row.amountDr);
            const memoType = row.memorandumTransaction?.memorandum_type;
            let remainingDr: number;

            if (crBalance >= drAmount) {
                crBalance -= drAmount;
                continue;
            } else if (crBalance > 0) {
                remainingDr = drAmount - crBalance;
                crBalance = 0;
            } else {
                remainingDr = drAmount;
            }

            const adjustedAmount = gstDue >= remainingDr ? remainingDr : gstDue;
            gstDue -= adjustedAmount;

            if (adjustedAmount > 0) {
                allocations.push({
                    memorandum_type: memoType,
                    amount: adjustedAmount,
                });
            }
        }

        const totalAdjusted = allocations.reduce((s, a) => s + a.amount, 0);

        if (totalAdjusted > 0) {
            await this.bhawaniQnatkControllerService.executeAction<UserDTO>(
                'LoanAccount',
                'deposit',
                {
                    ...previousData.data,
                    memorandum_type: allocations[0].memorandum_type,
                    transaction_type: 'PenalInterestAmountReceived',
                    Amount: totalAdjusted,
                    memorandumPenalty: totalAdjusted, // createNewTransaction: 1668, ek baar
                    penaltyAllocations: allocations, // memo entries: 417 x 4
                    gstEntry: 1,
                    memoPenalty: 1,
                    TransferMode: 0,
                },
                previousData.user,
                false,
                transaction,
            );
        }

        previousData.data.memoPenalty = 0;
        console.log('penalty hook - remaining gst due after penalty', gstDue);

        return previousData;
    }
}
