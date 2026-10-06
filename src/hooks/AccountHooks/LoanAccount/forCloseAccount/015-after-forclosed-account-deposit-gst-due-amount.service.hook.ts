import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import {
    AfterActionExecuteParams,
    AfterActionExecuteWithFilesParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import LoanAccount from 'src/models/Accounts/Loan/LoanAccount';
import { InjectModel } from '@nestjs/sequelize';
import { MemorandumTransactionRow } from 'src/models/Memorandum/MemorandumTransactionRow';
import { MemorandumTransaction } from 'src/models/Memorandum/MemorandumTransaction';
import { Op } from 'sequelize';
import { BhawaniConfig } from 'src/models/BhawaniConfig';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { UserDTO } from 'src/dto/user-token.dto';

@Injectable()
export class AfterForClosedAccountSubmitGstDueAmount extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        @InjectModel(MemorandumTransaction)
        private gstTransactionModel: typeof MemorandumTransaction,
        @InjectModel(MemorandumTransactionRow)
        private gstTransactionModelRow: typeof MemorandumTransactionRow,
        @InjectModel(BhawaniConfig) private configModel: typeof BhawaniConfig,
        private readonly bhawaniQnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteWithFilesParams<LoanAccount>,
        transaction: Transaction,
    ): Promise<AfterActionExecuteWithFilesParams<LoanAccount>> {
        //         previousData-GSTdeposit =>  AccountDepositDataDTO {
        //   name: 0,
        //   Amount: 1180,
        //   debit_account: DebitAccount {
        //     id: 1101,
        //     AccountNumber: 'OGN Cash Account',
        //     scheme_name: 'Cash Account',
        //     scheme_type: 'Default',
        //     scheme_sub_type: null,
        //     branch_id: 5,
        //     account_type: 'Default',
        //     Group: 'Cash Account',
        //     member: { id: 1623, name: 'OGN Default', FatherOrHusbandName: null },
        //     label: 'OGN Cash Account',
        //     value: 1101
        //   },
        //   branch_id: 5,
        //   staff_id: 127,
        //   memorandum_type: 'society_notice_sent',
        //   narration: '',
        //   created_at: '2025-12-24',
        //   transaction_reference_type: 'cash',
        //   transaction_reference: 'Cash',
        //   gstEntry: 1,
        //   transaction_type: 'Society Notice Charge Received',
        //   id: 300603
        // }

        // 🔹 Step 1: GST Due Amount
        let gstDue = Number(previousData.data.gst_due ?? 0);
        console.log('gst due', gstDue);
        if (gstDue <= 0) {
            return previousData;
        }
        const PENALTY_MEMORANDUM_TYPES = [
            'PenalInterestAmountDebit',
            'PenalInterestAmountReceived',
        ];

        const gstRowCr = await this.gstTransactionModelRow.findAll({
            include: [
                {
                    model: MemorandumTransaction,
                    as: 'memorandumTransaction',
                    attributes: ['memorandum_type'],
                    where: {
                        memorandum_type: {
                            [Op.notIn]: PENALTY_MEMORANDUM_TYPES,
                        },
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

        const gstRowDr = await this.gstTransactionModelRow.findAll({
            include: [
                {
                    model: MemorandumTransaction,
                    as: 'memorandumTransaction',
                    attributes: ['memorandum_type'],
                    where: {
                        memorandum_type: {
                            [Op.notIn]: PENALTY_MEMORANDUM_TYPES,
                        },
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

        let totalCr = gstRowCr.reduce(
            (sum, row) => sum + Number(row.amountCr),
            0,
        );

        const remainingDrRows: {
            row: MemorandumTransactionRow;
            memorandum_type: string | null;
            remainingDr: number;
        }[] = [];

        let crBalance = totalCr;

        for (const row of gstRowDr) {
            const drAmount = Number(row.amountDr);
            const memoType = row.memorandumTransaction?.memorandum_type ?? null;

            if (crBalance >= drAmount) {
                crBalance -= drAmount;
            } else if (crBalance > 0) {
                remainingDrRows.push({
                    row,
                    memorandum_type: memoType,
                    remainingDr: drAmount - crBalance,
                });
                crBalance = 0;
            } else {
                remainingDrRows.push({
                    row,
                    memorandum_type: memoType,
                    remainingDr: drAmount,
                });
            }
        }
        const adjustedRows: {
            rowId: number;
            memorandum_type: string | null;
            adjustedAmount: number;
        }[] = [];

        for (const item of remainingDrRows) {
            if (gstDue <= 0) break;

            const drAmount = item.remainingDr;

            if (gstDue >= drAmount) {
                adjustedRows.push({
                    rowId: item.row.id,
                    memorandum_type: item.memorandum_type,
                    adjustedAmount: drAmount,
                });
                gstDue -= drAmount;
            } else {
                adjustedRows.push({
                    rowId: item.row.id,
                    memorandum_type: item.memorandum_type,
                    adjustedAmount: gstDue,
                });
                gstDue = 0;
                break;
            }
        }
        console.log('data gst', gstDue);
        console.log(
            'GST CR rows',
            gstRowCr.map((r) => ({
                id: r.id,
                memo_id: r.memorandum_transaction_id,
                cr: r.amountCr,
            })),
        );
        console.log(
            'GST DR rows',
            gstRowDr.map((r) => ({
                id: r.id,
                type: r.memorandumTransaction?.memorandum_type,
                dr: r.amountDr,
            })),
        );
        console.log(
            'totalCr',
            totalCr,
            'remainingDrRows',
            remainingDrRows.length,
        );
        // throw new Error('gst 118');
        // console.log('adjustment Rows', adjustedRows);
        const gstType = await this.configModel.findAll({
            attributes: ['config_value'],
            where: { config_key: 'MEMORANDUM_TRANSACTION' },
        });
        console.log(gstType);
        const configArray = gstType?.[0]?.dataValues?.config_value ?? [];
        console.log(configArray);
        // throw new Error('gst type');
        console.log('configArray:', configArray);
        // adjustedRows banne ke baad, loop se pehle sort karo
        // Penalty wale rows ko priority do — baki sab apne original (chronological) order me rahenge
        // adjustedRows.sort((a, b) => {
        //     const aIsPenalty =
        //         a.memorandum_type === 'PenaltyAccountAmountDeposit';
        //     const bIsPenalty =
        //         b.memorandum_type === 'PenaltyAccountAmountDeposit';
        //     if (aIsPenalty && !bIsPenalty) return -1;
        //     if (!aIsPenalty && bIsPenalty) return 1;
        //     return 0; // JS ka sort stable hai (V8/Node me), so relative order preserve hoga
        // });
        // console.log('adjustedRows', adjustedRows);
        // throw new Error('adjustedRows');
        for (const adj of adjustedRows) {
            console.log('adj', adj);

            const matchedConfig = configArray.find(
                (cfg: any) => cfg.value === adj.memorandum_type,
            );

            // console.log('matchedConfig', matchedConfig);

            if (!matchedConfig) {
                console.warn(
                    `Config not found for memorandum_type: ${adj.memorandum_type}`,
                );
                continue;
            }

            // ✅ REQUIRED ASSIGNMENTS
            previousData.data.memorandum_type = matchedConfig.value;
            previousData.data.transaction_type = matchedConfig.label;

            // ✅ THIS IS WHAT YOU ASKED
            // previousData.data.Amount = adj.adjustedAmount;
            // previousData.data.gstEntry = true;

            console.log('Posting Data:', {
                memorandum_type: previousData.data.memorandum_type,
                transaction_type: previousData.data.transaction_type,
                Amount: previousData.data.Amount,
            });
            const data = {
                ...previousData.data,
                memorandum_type: matchedConfig.value,
                transaction_type: matchedConfig.label,
                Amount: adj.adjustedAmount,
                gstEntry: 1,
                memoPenalty: 0,
                TransferMode: 0,
                // file: undefined,
            };
            console.log('data', data);
            // throw new Error('GST DUE TRANSAction');
            if (previousData.data.gst_due > 0) {
                await this.bhawaniQnatkControllerService.executeAction<UserDTO>(
                    'LoanAccount',
                    'deposit',
                    data,
                    previousData.user,
                    false,
                    transaction,
                );
            }
        }
        console.log('Forclose GST uuid', previousData.data.uuid);
        return previousData;
    }
}
