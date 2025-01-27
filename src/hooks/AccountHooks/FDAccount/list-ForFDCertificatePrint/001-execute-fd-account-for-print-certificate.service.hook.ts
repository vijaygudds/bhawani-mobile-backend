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
export class FDAccountCertificateForPrint extends BaseHook {
    constructor(
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(JointMember) private joinMemberModel: typeof JointMember,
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
            // attributes: [
            //     'id',
            //     'AccountNumber',
            //     'member_id',
            //     'agent_id',
            //     'Amount',
            //     'branch_id',
            //     'staff_id',
            //     'created_at',
            // ],
            include: [
                {
                    model: Member,
                    as: 'member',
                    // attributes: [
                    //     'id',
                    //     'name',
                    //     'FatherOrHusbandName',
                    //     'CurrentAddress',
                    //     'PermanentAddress',
                    // ],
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
                // {
                //     model: JointMember,
                //     as: 'jointMember',
                //     attributes: ['account_id', 'Member_id'],
                // },
            ],
            where: {
                id: accountId,
                Group: 'FixedAndMis',
            },
        });
        let jointMemberArray = {};
        let jointMemberArrayRecord = {};
        if (accounts.ModeOfOperation === 'Joint') {
            const accJointMember = await this.joinMemberModel.findAll({
                where: {
                    account_id: accounts.id,
                },
            });

            // Extract member_ids from accJointMember
            jointMemberArray = accJointMember.map((item) => item.member_id);

            // Find members in memberModel with IDs in jointMemberArray
            const jointMembers = await this.memberModel.findAll({
                attributes: [
                    'id',
                    'name',
                    'member_no',
                    'FatherOrHusbandName',
                    'CurrentAddress',
                    'PermanentAddress',
                    'PhoneNos',
                    'AdharNumber',
                    'PanNo',
                    'DOB',
                    'member_no',
                    'RelationWithFatherField',
                    'MinorDOB',
                    'NomineeAge',
                    'Nominee',
                ],
                where: {
                    id: jointMemberArray,
                },
            });
            // Extract member_ids from accJointMember
            jointMemberArrayRecord = jointMembers.map((jMember) => jMember);

            // Now 'members' contains all members associated with the joint account
        }
        // console.log('jointMemberArray', jointMemberArray);
        console.log('jointMemberArrayRecord', jointMemberArrayRecord);
        const accountsJson = [];
        const accJson = accounts.toJSON();
        accJson.jointMemberData = jointMemberArrayRecord;
        accountsJson.push(accJson);
        accJson.maturityAmount =
            accJson.account_type === 'MIS'
                ? accJson.Amount
                : Math.round(
                      await this.accountService.getFDAmountForInterest(
                          accJson,
                          transaction,
                      ),
                  );

        accJson.accountCreatedDate = new MyDate(
            accJson.created_at,
        ).toStringFormatDate();
        accJson.maturity_date = new MyDate(
            accJson.maturity_date,
        ).toStringFormatDate();
        accJson.current_date =
            previousData.user.workingDate.toStringFormatDate();
        accJson.maturityAmountInWord = this.accountService.numberToWords(
            accJson.account_type === 'MIS'
                ? accJson.Amount
                : accJson.maturityAmount,
        );
        accJson.depositAmountInWord = this.accountService.numberToWords(
            accJson.Amount,
        );

        return accountsJson;
        // return accJson;
    }
}
