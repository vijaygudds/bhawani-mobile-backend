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
import Branch from 'src/models/Branch';
import JointMember from 'src/models/JointMember';

@Injectable()
export class MemberDetailsReportList extends BaseHook {
    constructor(
        @InjectModel(Member) private memberModel: typeof Member,
        private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('member list ', previousData);
        const filters = previousData.fetchOptions.where as any;
        const {
            member_id: memberId,
            from_date: fromDate,
            to_date: toDate,
            is_active: isActive,
            is_defaulter: isDefaulter,
            PanNo: pan,
            AdharNumber: aadhar,
            PhoneNos: phoneNumber,
            name,
            landmark,
            address,
            FilledForm60,
            member_type: memberType,
        } = filters;

        console.log('memberId', memberId);

        const whereClause: any = {};

        if (memberId) {
            whereClause.id = memberId;
        }
        if (fromDate && toDate) {
            whereClause.created_at = {
                [Op.between]: [fromDate, toDate],
            };
        }
        if (isActive != null) {
            whereClause.is_active = isActive;
        }
        if (isDefaulter != null) {
            whereClause.is_defaulter = isDefaulter;
        }
        if (pan) {
            whereClause.PanNo = pan;
        }
        if (aadhar) {
            whereClause.AdharNumber = aadhar;
        }
        if (phoneNumber) {
            whereClause.PhoneNos = phoneNumber;
        }
        if (name) {
            whereClause.name = {
                [Op.like]: `%${name}%`,
            };
        }
        if (landmark) {
            whereClause.landmark = {
                [Op.like]: `%${landmark}%`,
            };
        }
        if (address) {
            whereClause.CurrentAddress = {
                [Op.like]: `%${address}%`,
            };
        }
        if (FilledForm60 != undefined) {
            whereClause.FilledForm60 = FilledForm60;
        }
        if (memberType) {
            whereClause.member_type = memberType;
        }

        const memberData = await this.memberModel.findAll({
            // attributes: ['name', 'member_type', 'is_active'],
            where: whereClause,
            // include: [
            //     {
            //         model: Account,
            //         as: 'account',
            //     },
            //     {
            //         model: Staff,
            //         as: 'staff',
            //         attributes: ['id', 'name'],
            //     },
            //     {
            //         model: JointMember,
            //         as: 'jointMember',
            //         attributes: ['account_id', 'Member_id'],
            //     },
            // ],
        });

        const membersDataJson = [];
        for (const member of memberData) {
            const memberJson = member.toJSON();
            membersDataJson.push(memberJson);
        }
        console.log('membersDataJson', membersDataJson);
        return membersDataJson;

        // return accJson;
    }
}
