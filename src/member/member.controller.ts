import { Controller } from '@nestjs/common';
import { MemberService } from './member.service';

@Controller('member')
export class MemberController {
    constructor(private readonly memberService: MemberService) {}

    // @Post('add')
    // async addNewMember(@Body() member) {
    //     member.username = randomStringGenerator();
    //     member.password = randomStringGenerator();
    //     return this.memberService.addNewMember(member);
    // }
}
