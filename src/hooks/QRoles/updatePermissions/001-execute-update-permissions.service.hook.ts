import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import QRoles from 'src/qnatk/src/models/QRoles';

@Injectable()
export class updateRolePermissionHook extends BaseHook {
    constructor(
        @InjectModel(QRoles) private readonly qRolesModel: typeof QRoles,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<QRoles, any, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('updateRolePermissionHook', previousData.data);

        const { routeRoles, menuRoles, route, menu } = previousData.data;

        // Get all roles
        const allRoles = await this.qRolesModel.findAll({ transaction });

        for (const role of allRoles) {
            const permissions = role.permissions || { menus: [], routes: [] };

            // Add route to roles in routeRoles
            if (routeRoles.includes(role.id)) {
                if (!permissions.routes.includes(route)) {
                    permissions.routes.push(route);
                }
            } else {
                // Remove route from roles not in routeRoles
                permissions.routes = permissions.routes.filter(
                    (r) => r !== route,
                );
            }

            // Add menu to roles in menuRoles
            if (menuRoles.includes(role.id)) {
                if (!permissions.menus.includes(menu)) {
                    permissions.menus.push(menu);
                }
            } else {
                // Remove menu from roles not in menuRoles
                permissions.menus = permissions.menus.filter((m) => m !== menu);
            }

            role.permissions = permissions;
            role.changed('permissions', true);
            await role.save({ transaction });
        }

        return previousData;
    }
}
