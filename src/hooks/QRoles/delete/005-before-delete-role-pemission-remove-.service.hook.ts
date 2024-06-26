import { Injectable } from '@nestjs/common';
import { BeforeHookParams } from '../../../qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import QRolePermissions from 'src/qnatk/src/models/QRolePermissions';

@Injectable()
export class BeforeDeleteRoleRemoveRolePermissionDataHook extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(QRolePermissions)
        private permissionModel: typeof QRolePermissions,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('previousData delete role before', previousData);

        const permission = await this.permissionModel.findAll({
            where: {
                role_id: previousData.data.id,
            },
            transaction,
        });
        if (permission.length > 0) {
            for (const per of permission) {
                await per.destroy({ transaction });
            }
        }
        return previousData;
    }
}
