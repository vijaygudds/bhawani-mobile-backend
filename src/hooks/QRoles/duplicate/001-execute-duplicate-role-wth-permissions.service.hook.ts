import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ActionExecuteParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import QRolePermissions from 'src/qnatk/src/models/QRolePermissions';
import QRoles from 'src/qnatk/src/models/QRoles';

@Injectable()
export class DuplicateRolesWithPermissionsActionHook extends BaseHook {
    constructor(
        @InjectModel(QRoles) private readonly qRolesModel: typeof QRoles,
        @InjectModel(QRolePermissions)
        private readonly permissionModel: typeof QRolePermissions,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<QRoles, any, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        const existingRoles = await this.qRolesModel.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        console.log('existingRoles', existingRoles);
        if (existingRoles.name === previousData.data.name) {
            throw new ValidationException({
                name: [
                    'Please Provide Unique Role name this name is already Exist ',
                ],
            });
        }
        // throw new Error('Duplicate Roles Data');
        // console.log('Duplicate Roles permission Data', previousData.data);
        const existRolesPermission = await this.permissionModel.findAll({
            where: {
                role_id: previousData.data.id,
            },
            transaction,
        });
        console.log('existRolesPermission', existRolesPermission.length);

        const newRoles = await this.qRolesModel.create({
            name: previousData.data.name,
            permissions: previousData.data.permissions,
        });
        console.log('newRoles', newRoles);

        for (const permissions of existRolesPermission) {
            await this.permissionModel.create({
                role_id: newRoles.id,
                entity_action_id: permissions.entity_action_id,
                from_ips: permissions.from_ips,
                status: permissions.status,
            });
        }

        return previousData;
    }
}
