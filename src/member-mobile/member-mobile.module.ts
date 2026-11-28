import { forwardRef, Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from '../auth/auth.module';
import { Member } from '../models/Member';
import Account from '../models/Account';
import { MemberMobileController } from './member-mobile.controller';
import { MemberMobileService } from './member-mobile.service';
import { MemberMobileGuard } from './member-mobile.guard';
import { AccountTransactionRow } from '../models/AccountTransactionRow';

@Module({
    imports: [
        forwardRef(() => AuthModule),
        ThrottlerModule.forRoot([
            {
                ttl: 60000,
                limit: 5,
            },
        ]),
        SequelizeModule.forFeature([Member, Account, AccountTransactionRow]),
    ],
    controllers: [MemberMobileController],
    providers: [MemberMobileService, MemberMobileGuard],
    exports: [MemberMobileGuard],
})
export class MemberMobileModule {}
