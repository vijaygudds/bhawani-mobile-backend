import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { AfterActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Account from 'src/models/Account';
import { DefaultAccountTDSDataDTO } from './tds-account.dto';
import { InjectModel } from '@nestjs/sequelize';
import { Member } from 'src/models/Member';

@Injectable()
export class UpdateAccountOrAccountMemberAfterTDSTransaction extends BaseHook {
    priority = 2;

    constructor(
        private transactionService: TransactionService,
        private sequelize: Sequelize,
        private accountService: AccountService,
        @InjectModel(Account)
        private accountModel: typeof Account,
        @InjectModel(Member)
        private memberModel: typeof Member,
    ) {
        super();
    }

    async execute(
        previousData: AfterActionExecuteParams<
            Account,
            DefaultAccountTDSDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<Account, DefaultAccountTDSDataDTO, UserDTO>
    > {
        console.log(
            'previousData.data.credit_account befire =>>>',
            previousData.data,
        );
        if (
            previousData.data.credit_account.account_type == 'Default' &&
            !previousData.data.credit_account.pan_no
        ) {
            console.log('previousData.data.pan_no', previousData.data.pan_no);
            const account = await this.accountService.getAccountById(
                previousData.data.credit_account.value,
                transaction,
            );
            account.pan_no = previousData.data.pan_no;
            await account.save({ transaction });
            console.log('previousData.data account', account);
        } else {
            if (!previousData.data.credit_account.member.PanNo) {
                const member = await this.memberModel.findOne({
                    where: { id: previousData.data.credit_account.member.id },
                    transaction,
                });
                if (member) {
                    member.PanNo = previousData.data.pan_no;
                    await member.save({ transaction });
                }
            }
        }
        return previousData;
    }
}
