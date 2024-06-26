import { Injectable } from '@nestjs/common';
import Account from 'src/models/Account';
import { ActionExecuteParams } from 'src/qnatk/src';
import { Op, Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import TeleCaller from 'src/models/TeleCaller';
import { InjectModel } from '@nestjs/sequelize';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import Ro from 'src/models/Ro';
import Premium from 'src/models/Premium';
import QRoles from 'src/qnatk/src/models/QRoles';

@Injectable()
export class ExecuteDeleteRolesActionHook extends BaseHook {
    constructor(
        @InjectModel(QRoles)
        private role: typeof QRoles,
    ) {
        super();
    }
    async execute(
        previousData: ActionExecuteParams<TeleCaller>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('Execute Delete Roles', previousData);
        const existingRoles = await this.role.findOne({
            where: {
                id: previousData.data.id,
            },
            transaction,
        });
        if (existingRoles) {
            await existingRoles.destroy({ transaction });
        }

        return previousData;
    }
}
