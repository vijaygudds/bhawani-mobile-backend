import { Injectable } from '@nestjs/common';
import {
    BeforeActionExecuteParams,
    ILACExecute,
} from 'src/qnatk/src/dto/Hooks.dto';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Account from '../../../../models/Account';
import { InjectModel } from '@nestjs/sequelize';
import { AccountTransactionRow } from '../../../../models/AccountTransactionRow';
import { Op } from 'sequelize';
import Ro from 'src/models/Ro';
import TeleCaller from 'src/models/TeleCaller';
import AccountDocuments from 'src/models/AccountDocuments';

@Injectable()
export class ExecuteAccountDetailsHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(Account) private account: typeof Account,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
        @InjectModel(Ro)
        private roModel: typeof Ro,
        @InjectModel(TeleCaller)
        private callerModel: typeof TeleCaller,
        @InjectModel(AccountDocuments)
        private accountDocuments: typeof AccountDocuments,
    ) {
        super();
    }

    async execute(previousData: ILACExecute<UserDTO>) {
        const account = await this.account.findOne({
            include: ['agent', 'collector', 'premiums', 'member'],
            where: {
                id: previousData.fetchOptions.where['id'],
            },
        });
        const lastTransaction = await this.accountTransactionRow.findOne({
            where: {
                account_id: account.id,
                // transaction_type_id: { [Op.in]: [13, 39, 46] },
                amountCr: { [Op.ne]: 0 },
            },
            order: [['created_at', 'DESC']],
            limit: 1,
        });

        // Convert account to a plain object
        const plainAccount = account.toJSON();
        const ro = await this.roModel.findOne({ where: { id: account.mo_id } });
        const caller = await this.callerModel.findOne({
            where: { id: account.telecaller_id },
        });
        const memberDocuments = await this.accountDocuments.findOne({
            where: { member_id: account.member_id, documents_id: 15 },
        });
        console.log('memberDocuments', memberDocuments);
        plainAccount.currentRo = null;
        plainAccount.currentCaller = null;
        plainAccount.defaultDocDate = memberDocuments?.submitted_on;
        plainAccount.defaultDocDescription = memberDocuments?.Description;
        if (ro) {
            plainAccount.currentRo = ro.name;
            //     // throw new Error('test');
        }
        if (caller) {
            plainAccount.currentCaller = caller.name;
            //     // throw new Error('test');
        }

        // Add custom serial numbers to premium rows
        if (plainAccount.premiums && plainAccount.premiums.length > 0) {
            plainAccount.premiums = plainAccount.premiums.map(
                (premium, index) => ({
                    ...premium,
                    s_no: index + 1,
                }),
            );
        }

        return {
            Account: plainAccount,
            lastTransaction: lastTransaction ? lastTransaction.toJSON() : {},
        };
    }
}
