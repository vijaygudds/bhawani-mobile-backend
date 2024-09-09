import { Injectable } from '@nestjs/common';
import {
    AfterActionExecuteParams,
    BeforeActionExecuteParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { TransactionService } from '../../../../transaction/transaction.service';
import { AccountService } from '../../../../account/account.service';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from '../../../../qnatk/src/hooks/base-hook';
import { TRA_INTEREST_POSTING_IN_RECURRING } from 'src/dto/constants';
import { UserDTO } from 'src/dto/user-token.dto';
import { AccountDepositDataDTO } from '../../account-deposit.dto';
import { HelperService } from '../../../../helper/helper.service';
import RDAccount from 'src/models/Accounts/RD/RDAccount';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { InjectModel } from '@nestjs/sequelize';
import Premium from 'src/models/Premium';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class CheckLastDuePremiumPaidBeforeDueDate extends BaseHook {
    priority = 1;

    constructor(
        private transactionService: TransactionService,
        private accountService: AccountService,
        private helperService: HelperService,
        @InjectModel(Premium)
        private premiumModel: typeof Premium,
    ) {
        super();
    }

    async execute(
        previousData: BeforeActionExecuteParams<
            RDAccount,
            AccountDepositDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<
        AfterActionExecuteParams<RDAccount, AccountDepositDataDTO, UserDTO>
    > {
        const asOnDate = previousData.user.workingDate;
        console.log('previousData.data', previousData);

        const lastPremium = new MyDate(
            await this.accountService.getLastPremiumDate(
                previousData.modelInstance.id,
                transaction,
            ),
        ).addDays(1);

        console.log('asOnDate', asOnDate);
        if (lastPremium.isSmallerThan(asOnDate)) {
            console.log('last premium', lastPremium);
            throw new ValidationException({
                deposit_in_account: [
                    "Can't deposit Premiums Last Premium Due Date " +
                        (await this.accountService.getLastPremiumDate(
                            previousData.modelInstance.id,
                            transaction,
                        )),
                ],
            });
        }
        // throw new Error('vxlkvjlkjsd');
        return previousData;
    }
}
