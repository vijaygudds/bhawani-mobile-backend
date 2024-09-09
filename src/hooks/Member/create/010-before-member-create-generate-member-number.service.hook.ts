import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { CreateMemberDTO } from './member-create.dto';

@Injectable()
export class MemberCreateGenerateMemberNumber extends BaseHook {
    priority = 1;

    constructor(private memberService: MemberService) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        previousData.data.member_no =
            await this.memberService.generateNextMemberNumber();
        console.log('previousData.data member', previousData.data);
        // throw new Error('previousData.data member');
        const data = await this._validateData(
            previousData.data,
            CreateMemberDTO,
        );
        return { ...previousData, data };
    }
}
