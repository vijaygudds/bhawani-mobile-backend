import { Injectable } from '@nestjs/common';
import {
    AfterHookParamsWithFiles,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Branch from 'src/models/Branch';
import { Member } from 'src/models/Member';
import { Transaction } from 'sequelize';
import Scheme from 'src/models/Scheme';
import DefaultAccount from 'src/models/Accounts/Default/DefaultAccount';
import { SupplierDataDTO } from './supplier-create.dto';
import { UserDTO } from 'src/dto/user-token.dto';
import { SPACE } from 'src/dto/constants';
import Supplier from 'src/models/Memorandum/Supplier';

@Injectable()
export class CreateDefaultSupplierAccountOnSupplierCreate extends BaseHook {
    priority = 1;
    // AccountArray = defaultSchemeAccounts.SavingSchemeDefaultAccounts;

    constructor(
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(DefaultAccount)
        private accountModel: typeof DefaultAccount,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<
            Supplier,
            SupplierDataDTO,
            UserDTO
        >,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // previousData.data.member_no =
        // await this.memberService.generateNextMemberNumber();
        // this._validateData(previousData.data, CreateMemberDTO);
        console.log('previous Supplier Data => ', previousData.data);
        if (previousData.data.createAccount) {
            // throw new Error('createAccount');
            try {
                const branch = await this.branchModel.findOne({
                    where: { id: previousData.user.branch_id },
                    transaction,
                });
                // await previousData.user.branch..$get('branch', {
                //     where: {
                //         id: previousData.user.branch_id,
                //     },
                //     transaction,
                // });
                const accountScheme = await this.schemeModel.findOne({
                    where: { name: 'Sundry Creditor' },
                    transaction,
                });
                const accountNumber =
                    branch.Code +
                    SPACE +
                    previousData.modelInstance.name +
                    SPACE +
                    previousData.modelInstance.organization;
                await this.accountModel.create(
                    {
                        AccountNumber: accountNumber,
                        DefaultAC: 0,
                        scheme_id: accountScheme.id,
                        ModeOfOperation: 'Self',
                        ActiveStatus: 1,
                        member_id: 2,
                        branch_id: previousData.user.branch_id,
                        staff_id: previousData.user.id,
                        Amount: 0,
                        affectsBalanceSheet: 1,
                        PAndLGroup: accountScheme.name,
                        Group: accountScheme.name,
                        account_type: 'Default',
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
                        related_type: 'Model_Supplier',
                        related_type_id: previousData.modelInstance.id,
                        // other properties if needed
                    },
                    {
                        transaction,
                    },
                );
            } catch (error) {
                throw error;
            }
        }
        // throw new Error('last');
        return previousData;
    }
}

// export class DDSDefaultAccount {
//     name: string;
//     account_type: string;
//     PAndLGroup: string;
//     Group: string;
// }
