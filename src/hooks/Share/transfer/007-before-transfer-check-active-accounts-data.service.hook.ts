import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import { RATE_PER_SHARE, SPACE } from 'src/dto/constants';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Share from 'src/models/Share';
import { SharePurchaseDataDTO } from '../share-create.dto';
import { ShareService } from 'src/share/share.service';

@Injectable()
export class CheckActiveAccountInShareAccountData extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(Account)
        private accountModel: typeof Account,
        private shareService: ShareService,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            Share,
            SharePurchaseDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ) {
        console.log('previousData ===>  ', previousData.data);
        // console.log(
        //     'current member ===>  ',
        //     previousData.data.debit_account.member,
        // );
        const activeAccountCount = await this.accountModel.count({
            where: {
                member_id: previousData.data.debit_account.member.id,
                ActiveStatus: true,
                account_type: {
                    [Op.ne]: 'SM',
                },
            },
            transaction,
        });
        console.log('activeAccountCount ===> ', activeAccountCount);
        // if (activeAccountCount > 0 && activeAccountCount) {
        //     throw new ValidationException({
        //         debit_account: [
        //             `Cannot transfer all shares. You have ${activeAccountCount} active account(s).`,
        //             `Please ensure that all shares are transferred from inactive accounts.`,
        //         ],
        //     });
        // }
        console.log('Check Active Account Ok ');
        // throw new Error(`Cannot transfer all shares`);
        return previousData;
        // transactions: accountTransactions,
    }
}
