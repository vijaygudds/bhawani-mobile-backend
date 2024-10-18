import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParams,
    AfterHookParamsWithFiles,
} from 'src/qnatk/src/dto/Hooks.dto';
import { Transaction } from 'sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import TeleCallerAccountHistory from 'src/models/TeleCallerAccountHistory';
import ContainerRow from 'src/models/Stock/ContainerRow';
import Container from 'src/models/Stock/Container';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';

@Injectable()
export class ExecuteUpdateRoForAccountOnAssociationDelete extends BaseHook {
    priority = 3;

    constructor(
        @InjectModel(ContainerRow)
        private rowModel: typeof ContainerRow,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParams<Container>,
        transaction: Transaction,
    ): Promise<AfterHookParams<any>> {
        console.log('Container ', previousData.modelInstance);
        // throw new Error('association association delete');
        const associatedContainerRows = await this.rowModel.findAll({
            where: {
                container_id: previousData.data.id,
            },
            transaction,
        });
        console.log('associatedContainerRows', associatedContainerRows.length);
        if (associatedContainerRows.length > 0) {
            throw new ValidationException({
                name: [
                    'Can not Delete this Container because it  already  exists Containers Rows',
                ],
            });
        }

        await previousData.modelInstance.destroy({
            transaction,
        });
        return previousData;
    }
}
