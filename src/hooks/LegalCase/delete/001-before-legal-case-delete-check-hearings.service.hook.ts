import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { BeforeHookParams } from 'src/qnatk/src';
import { ValidationException } from 'src/qnatk/src/Exceptions/ValidationException';
import { UserDTO } from 'src/dto/user-token.dto';
import RoAccountAssociation from 'src/models/RoAccountAssociation';
import TeleCallerAccountHistory from 'src/models/TeleCallerAccountHistory';
import { LegalCaseHearing } from 'src/models/Legal/LegalCaseHearing';

@Injectable()
export class BeforeDeleteLegalCaseCheckRelatedHearingStages extends BaseHook {
    priority = 1;

    constructor(
        @InjectModel(LegalCaseHearing)
        private hearingModel: typeof LegalCaseHearing,
    ) {
        super();
    }

    async execute(
        previousData: BeforeHookParams<any>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('Legal Case', previousData.data);

        const hearing = await this.hearingModel.findAll({
            where: {
                legalcase_id: previousData.data.id,
            },
            transaction,
        });

        if (hearing.length > 0) {
            console.log('associate', hearing);
            throw new ValidationException({
                LegalCase: ['Legal Case has Hearing'],
            });
        }

        // throw new Error('Member Delete');
        return previousData;
    }
}
