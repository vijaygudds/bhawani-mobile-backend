import { Injectable } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import { BhawaniQnatkControllerService } from 'src/bhawani-qnatk-controller.service';
import { FilesService } from 'src/files/files.service';
import { defaultSchemeAccounts } from 'src/dto/default-scheme-accounts';
import Branch from 'src/models/Branch';
import Scheme from 'src/models/Scheme';
import SchemeHistory from 'src/models/Schemes/SchemeHistory';

@Injectable()
export class BeforeDeleteSchemeDeleteSchemeHistory extends BaseHook {
    priority = 1;
    AccountArray = defaultSchemeAccounts;
    constructor(
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(Branch)
        private branchModel: typeof Branch,
        @InjectModel(Scheme)
        private schemeModel: typeof Branch,
        @InjectModel(SchemeHistory)
        private historyModel: typeof SchemeHistory,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        const history = await this.historyModel.findAll({
            where: {
                scheme_id: previousData.data.id,
            },
            transaction,
        });

        for (const his of history) {
            // in loop delete like below
            await his.destroy({ transaction });
        }
        return previousData;
    }
}
