import { Injectable } from '@nestjs/common';
import {
    ActionExecuteParams,
    AfterHookParams,
    AfterHookParamsWithFiles,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { SchemeDataDTO } from '../scheme-create.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Branch from 'src/models/Branch';
import { Transaction } from 'sequelize';
import Scheme from 'src/models/Scheme';
import { defaultSchemeAccounts } from 'src/dto/default-scheme-accounts';
import SchemeHistory from 'src/models/Schemes/SchemeHistory';

@Injectable()
export class CreateSavingSchemeOnSavingSchemeCreate extends BaseHook {
    priority = 1;
    AccountArray = defaultSchemeAccounts.SavingSchemeDefaultAccounts;

    constructor(
        @InjectModel(SchemeHistory)
        private schemeHistoryModel: typeof SchemeHistory,
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: ActionExecuteParams<Scheme>,
        transaction: Transaction,
        // extraInfo: any,
        // passedExtraData: Record<string, any> | undefined,
    ): Promise<BeforeHookParams<any>> {
        // previousData.data.member_no =
        // await this.memberService.generateNextMemberNumber();
        // this._validateData(previousData.data, CreateMemberDTO);
        const scheme = await this.schemeModel.findOne({
            where: { id: previousData.data.id },
            transaction,
        });
        console.log('scheme.name', scheme.name);
        // throw new Error('error loading');

        await this.schemeHistoryModel.create(
            {
                scheme_id: scheme.id,
                old_scheme_json: scheme,
                current_scheme_json: scheme,
                created_at: previousData.user.workingDate.toString(),
            },
            {
                transaction,
            },
        );

        return previousData;
    }
}

// export class DDSDefaultAccount {
//     name: string;
//     account_type: string;
//     PAndLGroup: string;
//     Group: string;
// }
