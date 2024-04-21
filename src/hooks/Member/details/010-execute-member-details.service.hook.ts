import { Injectable } from '@nestjs/common';
import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { HelperService } from '../../../helper/helper.service';
import { AccountTransactionRow } from '../../../models/AccountTransactionRow';
import Account from '../../../models/Account';

@Injectable()
export class ExecuteAccountDetailsHook extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        private helperService: HelperService,
        @InjectModel(AccountTransactionRow)
        private accountTransactionRow: typeof AccountTransactionRow,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<Account, any, UserDTO>,
    ) {
        const member = previousData.modelInstance;

        const lastTransaction = await this.accountTransactionRow.findOne({
            include: [
                {
                    model: Account,
                    as: 'account',
                    where: {
                        member_id: member.id,
                    },
                },
            ],
            order: [['created_at', 'DESC']],
            limit: 1,
        });

        return {
            Member: member.toJSON(),
            lastTransaction: lastTransaction.toJSON(),
        };
    }
}
