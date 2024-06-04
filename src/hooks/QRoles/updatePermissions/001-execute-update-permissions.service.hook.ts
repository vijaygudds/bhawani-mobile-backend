import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ActionExecuteParams } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import QRoles from 'src/qnatk/src/models/QRoles';

@Injectable()
export class updateRolePermissionHook extends BaseHook {
    async execute(
        previousData: ActionExecuteParams<QRoles, any, UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('updateRolePermissionHook', previousData.data);
        return previousData;
    }
}
