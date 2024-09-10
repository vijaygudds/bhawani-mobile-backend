import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { HelperService } from '../helper/helper.service';

import { ClsService } from 'nestjs-cls';
import { AuthService } from './auth.service';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(
        private jwtService: JwtService,
        private helperService: HelperService,
        private readonly cls: ClsService,
        private readonly authService: AuthService,
        private configService: ConfigService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();
        const token = this.extractTokenFromHeader(request);
        if (!token) {
            console.log('Token not found');
            throw new UnauthorizedException();
        }
        try {
            // 💡 We're assigning the payload to the request object here
            // so that we can access it in our route handlers
            const secret =
                this.configService.get<string>('JWT_SECRET') +
                this.configService.get<string>('DB_HOST') +
                this.configService.get<string>('DB_NAME');

            const user = await this.jwtService.verifyAsync(token, { secret });

            if (
                this.authService.branchesAllowedLogin === false &&
                user.qRole.name !== 'admin'
            ) {
                console.log(
                    'this.authService.branchesAllowedLogin=> ' +
                        this.authService.branchesAllowedLogin +
                        ' and user.qRole.name=> ' +
                        user.qRole.name,
                );
                throw new UnauthorizedException(
                    'Branches are not allowed to login',
                );
            }

            if (
                user.userType === 'admin' &&
                (await this.authService.getUserBranchAllowLogin(
                    user.branch.id,
                )) === false &&
                user.qRole.name !== 'admin'
            ) {
                console.log('user.branch.is_active=> ' + user.branch.is_active);
                throw new UnauthorizedException('Branch is not active');
            }

            // user.workingDate = this.helperService.dateSystem(user.workingDate);

            // Extract the working date-time from the custom header
            const workingDateTime = request.headers['x-working-datetime'];
            if (workingDateTime) {
                user.workingDate =
                    this.helperService.dateSystem(workingDateTime);
            } else {
                user.workingDate = this.helperService.dateSystem(
                    user.workingDate,
                );
            }

            request['user'] = user;

            this.cls.set('user', user);
        } catch (error) {
            console.log('some thing else ', error);
            throw new UnauthorizedException();
        }
        return true;
    }

    private extractTokenFromHeader(request: Request): string | undefined {
        const [type, token] = request.headers.authorization?.split(' ') ?? [];
        return type === 'Bearer' ? token : undefined;
    }
}
