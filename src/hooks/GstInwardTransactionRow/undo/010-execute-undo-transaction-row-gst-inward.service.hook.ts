import { Injectable } from '@nestjs/common';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { ActionExecuteParams } from 'src/qnatk/src';
import Agent from 'src/models/Agent';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { AccountTransaction } from 'src/models/AccountTransaction';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import Account from 'src/models/Account';
import { Op } from 'sequelize';
import { GSTInward } from 'src/models/GSTInward';
import GstInwardTransactionRow from 'src/models/GstInwardTransactionRow';
import { UserDTO } from 'src/dto/user-token.dto';
import { SPACE } from 'src/dto/constants';

interface TaxGroup {
    igst?: number;
    cgst?: number;
    sgst?: number;
    taxRate?: string;
}

@Injectable()
export class ExecuteUndoGstInwardForTransactionRow extends BaseHook {
    priority = 1;
    constructor(
        @InjectModel(AccountTransaction)
        private transactionModel: typeof AccountTransaction,
        @InjectModel(AccountTransactionRow)
        private rowModel: typeof AccountTransactionRow,
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(GSTInward)
        private gstInwardTransaction: typeof GSTInward,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<
            GstInwardTransactionRow,
            any,
            UserDTO
        >,
        transaction: any,
    ): Promise<any> {
        console.log('data for undo execute', previousData.data);
        // throw new Error('vldkfjfflksjf');
        await this.gstInwardTransaction.destroy({
            where: { transaction_id: previousData.data.transaction_id },
            transaction,
        });

        return previousData;
    }
}
