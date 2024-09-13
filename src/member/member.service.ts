import { Injectable } from '@nestjs/common';
import { Member } from '../models/Member';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';
import { QueryTypes } from 'sequelize';

@Injectable()
export class MemberService {
    constructor(
        @InjectModel(Member) private memberModel: typeof Member,
        private sequelize: Sequelize,
    ) {}

    async addNewMember(member) {
        try {
            return await this.memberModel.create(member);
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }

    async generateNextMemberNumber() {
        const last_member_no: number = await this.memberModel.max('member_no');
        if (last_member_no === null) return 1;

        return last_member_no + 1;
    }
    async getEmiDueList() {
        try {
            const today = new Date();
            const threeDaysLater = new Date(today);
            threeDaysLater.setDate(today.getDate() + 3);

            // Format the dates to 'YYYY-MM-DD'
            const todayFormatted = today.toISOString().split('T')[0];
            const threeDaysLaterFormatted = threeDaysLater
                .toISOString()
                .split('T')[0];
            console.log('todayFormatted', todayFormatted);
            console.log('threeDaysLaterFormatted', threeDaysLaterFormatted);
            const duePremiums = await this.sequelize.query(
                `
                SELECT
                    p.account_id,
                    p.Amount,
                    p.DueDate,
                    a.AccountNumber,
                    (SELECT PhoneNos from members where members.id = a.member_id) as PhoneNos
                FROM premiums p
                JOIN accounts a ON p.account_id = a.id
                WHERE a.ActiveStatus = true
                AND p.DueDate BETWEEN :todayFormatted AND :threeDaysLaterFormatted

                AND p.PaidOn IS NULL
                LIMIT 2
            `,
                {
                    replacements: { todayFormatted, threeDaysLaterFormatted },
                    type: QueryTypes.SELECT,
                },
            );
            return duePremiums;
        } catch (err) {
            throw new ValidationException({
                general: [err.message],
            });
        }
    }
}
