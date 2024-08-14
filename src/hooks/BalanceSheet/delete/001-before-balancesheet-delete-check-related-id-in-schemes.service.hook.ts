import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import Scheme from 'src/models/Scheme';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';

@Injectable()
export class BeforeDeleteBalanceSheetCheckIDInRelatedAccount extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(AccountTransactionRow)
        private trRowModel: typeof AccountTransactionRow,
        @InjectModel(Scheme)
        private schemeModel: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Top Head Delete', previousData.data);
        const scheme = await this.schemeModel.findAll({
            where: {
                balance_sheet_id: previousData.data.id,
            },
            transaction,
        });

        if (scheme.length > 0) {
            console.log('Schemes ', scheme);
            throw new ValidationException({
                balance_sheet_id: ['Balance Sheet already have Schemes'],
            });
        }
        const associateAccountRows = await this.trRowModel.findAll({
            where: {
                balance_sheet_id: previousData.data.id,
            },
            transaction,
        });

        if (associateAccountRows.length > 0) {
            console.log('associate', associateAccountRows);
            throw new ValidationException({
                balance_sheet_id: [
                    'Balance Sheet id used In  Transaction Rows',
                ],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
