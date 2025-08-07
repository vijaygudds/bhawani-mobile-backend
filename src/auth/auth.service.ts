import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import Staff from '../models/Staff';
import { JwtService } from '@nestjs/jwt';
import QRolePermissions from '../qnatk/src/models/QRolePermissions';
import QRoles from '../qnatk/src/models/QRoles';
import { Member } from '../models/Member';
import Agent from '../models/Agent';
import Branch from 'src/models/Branch';
import { Op } from 'sequelize';
import { ConfigService } from '@nestjs/config';
import { Dealer } from 'src/models/Dealer';

@Injectable()
export class AuthService {
    public branchesAllowedLogin = true;
    constructor(
        @InjectModel(Staff) private staffModel: typeof Staff,
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Agent) private agentModel: typeof Agent,
        @InjectModel(Dealer) private dealerModel: typeof Dealer,
        @InjectModel(QRoles) private qRolesModel: typeof QRoles,
        @InjectModel(QRolePermissions)
        private qRolePermissionsModel: typeof QRolePermissions,
        private jwtService: JwtService,
        private configService: ConfigService, // Add this line
    ) {}

    async onModuleInit() {
        const branch = await this.branchModel.findOne({
            where: { id: { [Op.ne]: 1 } },
        });

        this.branchesAllowedLogin = branch?.allow_login;
    }

    async getUserBranchAllowLogin(branchId: number): Promise<boolean> {
        const branch = await this.branchModel.findOne({
            attributes: ['allow_login'],
            where: { id: branchId },
        });

        return branch?.allow_login;
    }

    async adminLogin(username: string, password: string): Promise<any> {
        const user = await this.staffModel.findOne({
            include: ['branch', 'qRole'],
            where: { username, is_active: true },
        });

        if (user && user.password === password) {
            const { password, ...result } = user.get();

            // Get current UTC dateSystem and time
            const nowUtc = new Date();

            // Convert to IST (UTC+5:30)
            const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
            const workingDate = new Date(nowUtc.getTime() + istOffset);

            // Format to MySQL dateSystem-only string "YYYY-MM-DD"
            const year = workingDate.getUTCFullYear();
            const month = workingDate.getUTCMonth() + 1; // getUTCMonth returns 0-11
            const day = workingDate.getUTCDate();
            const workingDateString = `${year}-${month
                .toString()
                .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

            const tokenData = {
                ...result,
                workingDate: workingDateString,
            };

            const secret =
                this.configService.get<string>('JWT_SECRET') +
                this.configService.get<string>('DB_HOST') +
                this.configService.get<string>('DB_NAME');

            const token = this.jwtService.sign(tokenData, { secret });

            const role = await this.qRolesModel.findOne({
                where: { id: user.q_role_id },
            });

            const permissions = [];
            if (role) {
                const permissionsModel =
                    await this.qRolePermissionsModel.findAll({
                        include: ['entityAction'],
                        where: { role_id: role.id, status: 1 },
                    });

                permissionsModel.forEach((permission) => {
                    permissions.push(
                        permission.entityAction.Action +
                            ':' +
                            permission.entityAction.BaseModel,
                    );
                });
            }

            // Add environment variables to the response
            const envVariables = {
                IS_LIVE: this.configService.get<string>('IS_LIVE') ?? false,
                DB_NAME: this.configService.get<string>('DB_NAME'),
                DB_HOST: this.configService.get<string>('DB_HOST'),
            };

            return {
                ...tokenData,
                role: role?.name,
                token,
                workingDate: workingDateString,
                permissions,
                userType: 'admin',
                envVariables,
            };
        }
        throw new BadRequestException('Username or password is incorrect');
    }

    async dateChange(
        username: string,
        newDate: string,
        branchId: number,
    ): Promise<any> {
        const user = await this.staffModel.findOne({
            include: ['branch', 'qRole'],
            where: { username },
        });

        const branch = await this.branchModel.findOne({
            where: { id: branchId },
        });

        const { password, ...result } = user.get();

        const tokenData = {
            ...result,
            branch_id: branchId,
            branch: branch,
            workingDate: newDate,
        };

        const secret =
            this.configService.get<string>('JWT_SECRET') +
            this.configService.get<string>('DB_HOST') +
            this.configService.get<string>('DB_NAME');

        const token = this.jwtService.sign(tokenData, { secret });

        const role = await this.qRolesModel.findOne({
            where: { id: user.q_role_id },
        });

        const permissions = [];
        if (role) {
            const permissionsModel = await this.qRolePermissionsModel.findAll({
                include: ['entityAction'],
                where: { role_id: role.id, status: 1 },
            });

            permissionsModel.forEach((permission) => {
                permissions.push(
                    permission.entityAction.Action +
                        ':' +
                        permission.entityAction.BaseModel,
                );
            });
        }

        const envVariables = {
            IS_LIVE: this.configService.get<string>('IS_LIVE') ?? false,
            DB_NAME: this.configService.get<string>('DB_NAME'),
            DB_HOST: this.configService.get<string>('DB_HOST'),
        };

        return {
            ...tokenData,
            token,
            workingDate: newDate,
            userType: 'admin',
            role: role?.name,
            permissions,
            envVariables,
        };
    }

    async branchChange(username: string, newBranchId: number): Promise<any> {
        const user = await this.staffModel.findOne({
            include: ['qRole'],
            where: { username },
        });

        console.log('permitted_branches', user.permitted_branches);

        const isBranchPermitted =
            user.permitted_branches &&
            user.permitted_branches.find((branch) => branch.id === newBranchId);

        if (!isBranchPermitted) {
            throw new BadRequestException('Branch not permitted');
        }

        const branch = await this.branchModel.findOne({
            where: { id: newBranchId },
        });

        const { password, ...result } = user.get();

        // Get current UTC dateSystem and time
        const nowUtc = new Date();

        // Convert to IST (UTC+5:30)
        const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
        const workingDate = new Date(nowUtc.getTime() + istOffset);

        // Format to MySQL dateSystem-only string "YYYY-MM-DD"
        const year = workingDate.getUTCFullYear();
        const month = workingDate.getUTCMonth() + 1; // getUTCMonth returns 0-11
        const day = workingDate.getUTCDate();
        const workingDateString = `${year}-${month
            .toString()
            .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

        const tokenData = {
            ...result,
            branch_id: newBranchId,
            branch: branch.toJSON(),
            workingDate: workingDateString,
        };

        const secret =
            this.configService.get<string>('JWT_SECRET') +
            this.configService.get<string>('DB_HOST') +
            this.configService.get<string>('DB_NAME');

        const token = this.jwtService.sign(tokenData, { secret });

        const role = await this.qRolesModel.findOne({
            where: { id: user.q_role_id },
        });

        const permissions = [];
        if (role) {
            const permissionsModel = await this.qRolePermissionsModel.findAll({
                include: ['entityAction'],
                where: { role_id: role.id, status: 1 },
            });

            permissionsModel.forEach((permission) => {
                permissions.push(
                    permission.entityAction.Action +
                        ':' +
                        permission.entityAction.BaseModel,
                );
            });
        }

        const envVariables = {
            IS_LIVE: this.configService.get<string>('IS_LIVE') ?? false,
            DB_NAME: this.configService.get<string>('DB_NAME'),
            DB_HOST: this.configService.get<string>('DB_HOST'),
        };

        return {
            ...tokenData,
            token,
            workingDate: workingDateString,
            permissions,
            role: role?.name,
            userType: 'admin',
            envVariables,
        };
    }

    async memberLogin(username: string, password: string): Promise<any> {
        const member = await this.memberModel.findOne({
            where: { username },
        });

        if (member && member.password === password) {
            const { password, ...result } = member.get();

            // Get current UTC dateSystem and time
            const nowUtc = new Date();

            // Convert to IST (UTC+5:30)
            const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
            const workingDate = new Date(nowUtc.getTime() + istOffset);

            // Format to MySQL dateSystem-only string "YYYY-MM-DD"
            const year = workingDate.getUTCFullYear();
            const month = workingDate.getUTCMonth() + 1; // getUTCMonth returns 0-11
            const day = workingDate.getUTCDate();
            const workingDateString = `${year}-${month
                .toString()
                .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

            const tokenData = {
                ...result,
                workingDate: workingDateString,
            };
            const secret =
                this.configService.get<string>('JWT_SECRET') +
                this.configService.get<string>('DB_HOST') +
                this.configService.get<string>('DB_NAME');

            const token = this.jwtService.sign(tokenData, { secret });
            // const token = this.jwtService.sign(tokenData);
            const permissions = [];

            return {
                ...tokenData,
                token,
                workingDate: workingDateString,
                permissions,
                userType: 'member',
            };
        }
        throw new BadRequestException('Username or password is incorrect');
    }

    async agentLogin(username: string, password: string): Promise<any> {
        const agent = await this.agentModel.findOne({
            include: ['member'],
            where: { username },
        });

        if (agent && agent.password === password) {
            const { password, ...result } = agent.get();

            // Get current UTC dateSystem and time
            const nowUtc = new Date();

            // Convert to IST (UTC+5:30)
            const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
            const workingDate = new Date(nowUtc.getTime() + istOffset);

            // Format to MySQL dateSystem-only string "YYYY-MM-DD"
            const year = workingDate.getUTCFullYear();
            const month = workingDate.getUTCMonth() + 1; // getUTCMonth returns 0-11
            const day = workingDate.getUTCDate();
            const workingDateString = `${year}-${month
                .toString()
                .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

            const tokenData = {
                ...result,
                workingDate: workingDateString,
            };
            const secret =
                this.configService.get<string>('JWT_SECRET') +
                this.configService.get<string>('DB_HOST') +
                this.configService.get<string>('DB_NAME');

            const token = this.jwtService.sign(tokenData, { secret });

            // const token = this.jwtService.sign(tokenData);
            const permissions = [];

            return {
                ...tokenData,
                token,
                workingDate: workingDateString,
                permissions,
                userType: 'agent',
            };
        }
        throw new BadRequestException('Username or password is incorrect');
    }
    async dealerLogin(username: string, password: string): Promise<any> {
        const dealer = await this.dealerModel.findOne({
            // include: ['member'],
            where: { username },
        });

        if (dealer && dealer.password === password) {
            const { password, ...result } = dealer.get();

            // Get current UTC dateSystem and time
            const nowUtc = new Date();

            // Convert to IST (UTC+5:30)
            const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
            const workingDate = new Date(nowUtc.getTime() + istOffset);

            // Format to MySQL dateSystem-only string "YYYY-MM-DD"
            const year = workingDate.getUTCFullYear();
            const month = workingDate.getUTCMonth() + 1; // getUTCMonth returns 0-11
            const day = workingDate.getUTCDate();
            const workingDateString = `${year}-${month
                .toString()
                .padStart(2, '0')}-${day.toString().padStart(2, '0')}`;

            const tokenData = {
                ...result,
                workingDate: workingDateString,
            };
            const secret =
                this.configService.get<string>('JWT_SECRET') +
                this.configService.get<string>('DB_HOST') +
                this.configService.get<string>('DB_NAME');

            const token = this.jwtService.sign(tokenData, { secret });

            // const token = this.jwtService.sign(tokenData);
            const permissions = [];

            return {
                ...tokenData,
                token,
                workingDate: workingDateString,
                permissions,
                userType: 'dealer',
            };
        }
        throw new BadRequestException('Username or password is incorrect');
    }
}
