import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class MemberMobileGuard implements CanActivate {
    constructor(
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const request = context.switchToHttp().getRequest();

        const authHeader = request.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedException('Authorization token required');
        }

        const token = authHeader.substring(7);

        const secret =
            this.configService.get<string>('JWT_SECRET') +
            this.configService.get<string>('DB_HOST') +
            this.configService.get<string>('DB_NAME');

        try {
            const payload = await this.jwtService.verifyAsync(token, {
                secret,
            });

            if (
                payload.userType !== 'member' ||
                payload.mobileApp !== true ||
                !payload.sub
            ) {
                throw new UnauthorizedException('Invalid member mobile token');
            }

            request.user = {
                id: payload.sub,
                userType: payload.userType,
                mobileApp: payload.mobileApp,
            };

            return true;
        } catch {
            throw new UnauthorizedException('Invalid or expired token');
        }
    }
}
