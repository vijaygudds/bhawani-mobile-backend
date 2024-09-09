import { Injectable } from '@nestjs/common';
import { Hook } from 'src/qnatk/src/hooks/hook.decorator';
import {
    AfterHookParamsWithFiles,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { SchemeDataDTO } from '../../scheme-create.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { HookNames } from 'src/dto/Hooks';
import Branch from 'src/models/Branch';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import { Transaction } from 'sequelize';
import Scheme from 'src/models/Scheme';
import { defaultSchemeAccounts } from 'src/dto/default-scheme-accounts';

@Injectable()
export class CreateDefaultAccountOnDDSSchemeCreate extends BaseHook {
    priority = 1;
    DDSAccountArray = defaultSchemeAccounts.DDSSchemeDefaultAccounts;

    constructor(
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Branch, SchemeDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        console.log('entrt in Scheme Default AccountHopojsdfdfjlfsjfls');
        // previousData.data.member_no =
        // await this.memberService.generateNextMemberNumber();
        // this._validateData(previousData.data, CreateMemberDTO);
        try {
            const branches = await this.branchModel.findAll({ transaction });
            console.log('entrt in Scheme Default Account Creatre');
            for (const branch of branches) {
                const branchcode = branch.Code;
                const branchMember = await this.memberModel.findOne({
                    where: { name: branchcode + ' Default' },
                    transaction,
                });
                if (!branchMember) throw new Error('Branch Member not found');
                for (const defaultAccount of this.DDSAccountArray) {
                    console.log(
                        'entrt in Scheme Default Account Creatre====> ',
                        this.DDSAccountArray,
                    );
                    const accountScheme = await this.schemeModel.findOne({
                        where: { name: defaultAccount['under_scheme'] },
                        transaction,
                    });
                    const accountNumber =
                        branchcode +
                        ' ' +
                        defaultAccount['intermediate_text'] +
                        ' ' +
                        previousData.data.name;
                    await this.accountModel.create(
                        {
                            AccountNumber: accountNumber,
                            DefaultAC: 1,
                            scheme_id: accountScheme.id,
                            ModeOfOperation: 'Self',
                            ActiveStatus: 1,
                            member_id: branchMember.id,
                            branch_id: branch.id,
                            staff_id: previousData.user.id,
                            Amount: 0,
                            affectsBalanceSheet: 1,
                            PAndLGroup: defaultAccount['PAndLGroup'],
                            Group: defaultAccount['Group'],
                            account_type: null,
                            repayment_mode: 'Cash',
                            insurance_tenure: '1 Year',
                            new_or_renew: 'New',
                            dealer_id: 0,
                            bike_surrendered: 0,
                            is_given_for_legal_process: 0,
                            is_in_legal: 0,
                            agent_id: 0,
                            bank_account_limit: 0,
                            scheme_name: accountScheme.name,
                            scheme_type: accountScheme.SchemeType,
                            scheme_sub_type: accountScheme.type,
                            scheme_json: accountScheme.toJSON(),

                            // other properties if needed
                        },
                        {
                            transaction,
                        },
                    );
                    console.log(
                        'entrt in Scheme Default AccountaccountNumber====> ',
                        accountNumber,
                    );
                }
            }
        } catch (error) {
            throw error;
        }
        return previousData;
    }
}

// export class DDSDefaultAccount {
//     name: string;
//     account_type: string;
//     PAndLGroup: string;
//     Group: string;
// }
