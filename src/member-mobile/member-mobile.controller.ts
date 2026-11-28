import {
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Post,
    Query,
    Get,
    BadRequestException,
    UseGuards,
    Req,
} from '@nestjs/common';
import { Request } from 'express';
import { MemberMobileService } from './member-mobile.service';
import { MemberMobileGuard } from './member-mobile.guard';
import { Throttle } from '@nestjs/throttler';
import { ThrottlerGuard } from '@nestjs/throttler';

interface MemberMobileRequest extends Request {
    user: {
        id: number;
        userType: string;
        mobileApp: boolean;
    };
}

@Controller('member-mobile')
export class MemberMobileController {
    constructor(private readonly memberMobileService: MemberMobileService) {}

    @Post('auth/login')
    @UseGuards(ThrottlerGuard)
    @Throttle({ default: { limit: 5, ttl: 60000 } })
    @HttpCode(HttpStatus.OK)
    async login(@Body() body: { username: string; password: string }) {
        if (
            typeof body?.username !== 'string' ||
            !body.username.trim() ||
            typeof body?.password !== 'string' ||
            !body.password
        ) {
            throw new BadRequestException('Username and password are required');
        }

        return this.memberMobileService.login(
            body.username.trim(),
            body.password,
        );
    }

    @Get('dashboard')
    @UseGuards(MemberMobileGuard)
    async getDashboard(@Req() request: MemberMobileRequest) {
        return this.memberMobileService.getDashboard(request.user.id);
    }

    @Get('history')
    @UseGuards(MemberMobileGuard)
    async getHistory(
        @Req() request: MemberMobileRequest,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.memberMobileService.getHistory(
            request.user.id,
            Number(page) || 1,
            Number(limit) || 20,
        );
    }
}
