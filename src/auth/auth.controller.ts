import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthGuard } from './auth.guard';

@Controller('auth')
export class AuthController {
    constructor(private authService: AuthService) {}

    @Post('admin-login')
    login(
        @Body('username') username: string,
        @Body('password') password: string,
    ) {
        return this.authService.adminLogin(username, password);
    }

    @Post('member-login')
    memberLogin(
        @Body('username') username: string,
        @Body('password') password: string,
    ) {
        return this.authService.memberLogin(username, password);
    }

    @Post('agent-login')
    agentLogin(
        @Body('username') username: string,
        @Body('password') password: string,
    ) {
        return this.authService.agentLogin(username, password);
    }

    @Get('dateChange/:username/:newDate')
    @UseGuards(AuthGuard)
    dateChange(
        @Param('username') username: string,
        @Param('newDate') newDate: string,
    ) {
        return this.authService.dateChange(username, newDate);
    }

    // @Get('branchChange/:username/:newBranchId')
    // @UseGuards(AuthGuard)
    // branchChange(
    //     @Param('username') username: string,
    //     @Param('newBranchId') newBranchId: string,
    // ) {
    //     return this.authService.branchChange(username, newBranchId);
    // }
}
