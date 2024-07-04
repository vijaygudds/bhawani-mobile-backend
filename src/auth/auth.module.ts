import { forwardRef, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { SequelizeModule } from '@nestjs/sequelize';
import { AuthService } from './auth.service';
import Staff from '../models/Staff';
import { JwtModule } from '@nestjs/jwt';
import { AppModule } from '../app.module';

@Module({
    imports: [
        SequelizeModule.forFeature([Staff]),
        JwtModule.register({
            global: true,
            secret: 'jwtConstants.secret',
            signOptions: { expiresIn: '60d' },
        }),
        forwardRef(() => AppModule),
    ],
    controllers: [AuthController],
    providers: [AuthService],
    exports: [AuthService],
})
export class AuthModule {}
