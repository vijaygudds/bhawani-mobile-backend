import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { AccountTransactionRequest } from 'src/models/AccountTransactionRequest';

@Injectable()
export class beforeDeleteTransactionRowUpdateRowInRequestRecord extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(AccountTransactionRequest)
        private requestModel: typeof AccountTransactionRequest,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log(
            'before transaction remove Remove related transaction Rows',
            previousData.data,
        );
        // throw new Error('before transaction remove');
        // Mapping deletedRowsData to create a transaction_json array
        const transaction_json = previousData.data.deletedRowsData.map(
            (row) => ({
                s_no: row.s_no,
                amountDr: row.amountDr,
                amountCr: row.amountCr,
                voucher_no: row.voucher_no,
                id: row.id,
                transaction_id: row.transaction_id,
                transaction_type_id: row.transaction_type_id,
                account_id: row.account_id,
                account: row.account?.AccountNumber,
                branch_id: row.branch_id,
                created_at: row.created_at,
                reference_account_id: row.reference_account_id,
                reference_account: row.referenceAccount?.AccountNumber,
                side: row.side,
                uuid: row.uuid,
            }),
        );

        // const request = await this.requestModel.findOne({
        //     where: { uuid: previousData.data.uuid },
        //     transaction,
        // });
        let request;

        if (previousData.data.uuid) {
            request = await this.requestModel.findOne({
                where: { uuid: previousData.data.uuid },
                transaction,
            });
            // console.log('transaction delete and request model ', request);
        } else if (previousData.data.deletedRowsData?.[0]?.transaction_id) {
            request = await this.requestModel.findOne({
                where: {
                    transaction_id:
                        previousData.data.deletedRowsData[0].transaction_id,
                },
                transaction,
            });
        }

        // Saving the JSON objects into request.transaction_json
        // const request = {
        //     transaction_json: transaction_json,
        // };

        // console.log('request ', request);
        // throw new Error('before');
        // if (request) {
        //     request.transaction_json = transaction_json;
        //     await request.save({ transaction });
        // }
        if (request) {
            request.transaction_json = JSON.stringify(transaction_json); // Convert the array to JSON string
            await request.save({ transaction });
        }
        console.log('request.transaction_json', request.transaction_json);
        // throw new Error('test');

        console.log('remove Trasanction Row Hook Working ');
        return previousData;
    }
}
