import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ILACExecute } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import Staff from 'src/models/Staff';
import { Op } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import Document from 'src/models/Document';
import FDAccount from 'src/models/Accounts/FixedAndMis/FDAccount';
import Branch from 'src/models/Branch';
import JointMember from 'src/models/JointMember';
import { MyDate } from 'src/helper/my-date';

@Injectable()
export class SMAccountShareCertificateForPrint extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Member) private memberModel: typeof Member,
        private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const accountId = (previousData.fetchOptions.where as any).account_id;

        const accounts = await this.accountModel.findOne({
            include: [
                {
                    model: Member,
                    as: 'member',
                    attributes: [
                        'id',
                        'name',
                        'member_no',
                        'FatherOrHusbandName',
                        'CurrentAddress',
                        'PermanentAddress',
                    ],
                    // include: [
                    //     {
                    //         model: Account,
                    //         as: 'accounts',
                    //         attributes: ['id', 'AccountNumber'],
                    //         where: { account_type: 'SM', ActiveStatus: true },
                    //     },
                    // ],
                },
                {
                    model: Staff,
                    as: 'staff',
                    attributes: ['id', 'name'],
                },
                {
                    model: Branch,
                    as: 'branch',
                    attributes: ['id', 'name'],
                },
            ],
            where: {
                id: accountId,
                Group: 'Share Capital',
            },
        });
        // console.log('jointMemberArray', jointMemberArray);
        const accountsJson = [];
        const accJson = accounts.toJSON();
        accountsJson.push(accJson);
        // accJson.maturityAmount =
        //     accJson.account_type === 'MIS'
        //         ? accJson.Amount
        //         : Math.round(
        //               await this.accountService.getFDAmountForInterest(
        //                   accJson,
        //                   transaction,
        //               ),
        //           );

        accJson.openingDate = new MyDate(
            accJson.created_at,
        ).toStringFormatDate();
        // accJson.maturity_date = new MyDate(
        //     accJson.maturity_date,
        // ).toStringFormatDate();
        accJson.current_date =
            previousData.user.workingDate.toStringFormatDate();
        accJson.noOfShare =
            (accJson.CurrentBalanceCr +
                accJson.OpeningBalanceCr -
                (accJson.CurrentBalanceDr + accJson.OpeningBalanceDr)) /
            100;
        accJson.totalAmount =
            accJson.CurrentBalanceCr +
            accJson.OpeningBalanceCr -
            (accJson.CurrentBalanceDr + accJson.OpeningBalanceDr);

        const certificateNo = (previousData.fetchOptions.where as any)
            .shareCertificateNo;

        const updateAccount = await this.accountModel.findOne({
            where: {
                id: accountId,
                account_type: 'SM',
                shareCertificateNo: null,
            },
            transaction,
        });
        if (updateAccount) {
            updateAccount.shareCertificateNo = certificateNo;
            await updateAccount.save({ transaction });
            // console.log('account sm updated');
        }
        return accountsJson;
        // return accJson;
    }
}
