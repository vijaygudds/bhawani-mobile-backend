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
    @Post('dealer-login')
    dealerLogin(
        @Body('username') username: string,
        @Body('password') password: string,
    ) {
        return this.authService.dealerLogin(username, password);
    }

    @Get('dateChange/:username/:newDate/:branchId')
    @UseGuards(AuthGuard)
    dateChange(
        @Param('username') username: string,
        @Param('newDate') newDate: string,
        @Param('branchId') branchId: number,
    ) {
        return this.authService.dateChange(username, newDate, branchId);
    }

    @Get('branchChange/:username/:newBranchId')
    @UseGuards(AuthGuard)
    branchChange(
        @Param('username') username: string,
        @Param('newBranchId') newBranchId: number,
    ) {
        return this.authService.branchChange(username, newBranchId);
    }
}
