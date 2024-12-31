import { Injectable } from '@nestjs/common';

import { BeforeActionExecuteParams } from 'src/qnatk/src/dto/Hooks.dto';
import { Sequelize } from 'sequelize-typescript';
import { AccountTransactionRow } from 'src/models/AccountTransactionRow';
import { InjectModel } from '@nestjs/sequelize';
import { HelperService } from 'src/helper/helper.service';
import { RATE_PER_SHARE, SPACE } from 'src/dto/constants';
import { Op, Transaction } from 'sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { UserDTO } from 'src/dto/user-token.dto';
import Share from 'src/models/Share';
import { SharePurchaseDataDTO } from '../share-create.dto';
import Account from 'src/models/Account';
import { ShareService } from 'src/share/share.service';

@Injectable()
export class CheckShareCountOfBuyBackShareAccountData extends BaseHook {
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
        console.log(
            'current member ===>  ',
            previousData.data.debit_account.member,
        );
        const totalShare = await this.shareService.getTotalShareCount(
            previousData.data.Amount,
            previousData.data.debit_account.member.id,
            transaction,
        );
        const transferShare = await this.shareService.convertAmountToNumber(
            previousData.data.Amount,
        );
        if (transferShare === totalShare) {
            // throw new ValidationException({
            //     Amount: ['You have already bought share for this amount'],
            // });
            const existLoanAndDepositAccount = await this.accountModel.findAll({
                where: {
                    member_id: previousData.data.debit_account.member.id,
                    // id: { [Op.ne]: previousData.data.deposit_in_account.id },
                    ActiveStatus: true,
                    scheme_type: {
                        [Op.in]: ['Recurring', 'DDS', 'FixedAndMis', 'Loan'],
                    },
                },
            });
            const foundAccounts: any[] = [];

            // Iterate over the results and push each account into the array
            existLoanAndDepositAccount.forEach((account) => {
                // if (
                //     account.scheme_type !== 'Loan' &&
                //     account.id !== previousData.data.deposit_in_account.id
                // ) {
                //     foundAccounts.push(account.AccountNumber); // Convert the Sequelize instance to JSON
                // }
                if (
                    !(
                        account.scheme_type === 'Loan' &&
                        account.id === previousData.data.deposit_in_account.id
                    )
                ) {
                    foundAccounts.push(account.AccountNumber); // Push the AccountNumber to foundAccounts
                }
            });

            // Now you can use foundAccounts array for display purposes
            console.log('Found Accounts:', foundAccounts);
            if (foundAccounts.length > 0) {
                throw new ValidationException({
                    debit_account: [
                        'Cannot BuyBack Share Transaction  your Active Account Exist Please DeActive First Then Try Again' +
                            SPACE +
                            foundAccounts,
                    ],
                });
            }
        }
        // throw new Error('Could');
        console.log('Check Active Loan & Deposit Account on this Member  Ok ');
        return previousData;
        // transactions: accountTransactions,
    }
}
