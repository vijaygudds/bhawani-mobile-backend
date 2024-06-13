import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { InjectModel } from '@nestjs/sequelize';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import { Injectable } from '@nestjs/common';
import BankBranch from 'src/models/BankBranch';

@Injectable()
export class CheckMinimumBalanceOfTransferInShareAccountData extends BaseHook {
    priority = 1;

    constructor(
        private sequelize: Sequelize,
        @InjectModel(BankBranch)
        private branchModel: typeof BankBranch,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<BankBranch, any, UserDTO>,
        transaction: Transaction,
    ) {
        // console.log('branches existsSync', previousData.data);
        // throw new Error('Bank');
        const findBranches = await this.branchModel.findAll({
            where: {
                bank_id: previousData.data.id,
            },
            transaction,
        });

        if (findBranches.length > 0) {
            throw new ValidationException({
                bank: [
                    'You Can not Delete this Bank, this bank has branches, Please delete all branches for this bank',
                ],
            });
        }
        return previousData;
    }
}
