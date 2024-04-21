import { Injectable } from '@nestjs/common';
import { Member } from '../models/Member';
import { InjectModel } from '@nestjs/sequelize';
import { Sequelize } from 'sequelize-typescript';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';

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
}
