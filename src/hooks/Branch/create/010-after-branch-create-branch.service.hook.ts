import { Injectable } from '@nestjs/common';
import {
    AfterHookParamsWithFiles,
    BeforeHookParams,
} from 'src/qnatk/src/dto/Hooks.dto';
import { InjectModel } from '@nestjs/sequelize';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import Branch from 'src/models/Branch';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import { Op, Transaction } from 'sequelize';
import { defaultSchemeAccounts } from '../../../dto/default-scheme-accounts';
import { BranchDataDTO } from './branch-create.dto';
import Scheme from 'src/models/Scheme';
import { ACCOUNT_TYPES, BRANCH_AND_DIVISIONS, SPACE } from 'src/dto/constants';
import Closing from 'src/models/Closing';
import Staff from 'src/models/Staff';
import { BhawaniQnatkControllerService } from '../../../bhawani-qnatk-controller.service';

@Injectable()
export class CreateAllSchemeDefaultAccountsOnBranchCreate extends BaseHook {
    priority = 1;
    AccountArray = defaultSchemeAccounts;

    constructor(
        @InjectModel(Branch) private branchModel: typeof Branch,
        @InjectModel(Account) private accountModel: typeof Account,
        @InjectModel(Member) private memberModel: typeof Member,
        @InjectModel(Staff) private staffModel: typeof Staff,
        @InjectModel(Scheme) private schemeModel: typeof Scheme,
        @InjectModel(Closing) private closingModel: typeof Closing,
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Branch, BranchDataDTO>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // previousData.data.member_no =
        // await this.memberService.generateNextMemberNumber();
        previousData.data = await this._validateData(
            previousData.data,
            BranchDataDTO,
        );
        try {
            const defaultStaff = await this.createDefaultStaff(
                previousData.modelInstance,
                transaction,
            );
            console.log('staff====>>>', defaultStaff);
            const defaultMember = await this.createDefaultMember(
                previousData.modelInstance,
                defaultStaff,
                transaction,
            );
            // const defaultStaffInfo = {
            //     name: previousData.modelInstance.name,
            //     username: previousData.modelInstance.name,
            //     password: 'admin',
            //     AccessLevel: 20,
            //     branch_id: previousData.modelInstance.id,
            // };
            // console.log('this.getDefaultMember=> ', defaultMember.name);
            // console.log('ldsfjdljdflsdjfdlfjfsjdlfdjlfjflsdjfljlf=> ');
            // const staff = await this.qnatkControllerService.addNew<UserDTO>(
            //     'Staff',
            //     defaultStaffInfo,
            //     previousData.user,
            //     transaction,
            // );

            // throw new Error('test');
            const accountTypes = ACCOUNT_TYPES.split(',');
            for (const type of accountTypes) {
                const allSchemesOfType = await this.schemeModel.findAll({
                    where: { SchemeType: type },
                    transaction,
                });
                for (const scheme of allSchemesOfType) {
                    // console.log('scheme', scheme);
                    let Accounts;

                    switch (scheme.type) {
                        case 'Current':
                            console.log('CURREN======> ', scheme.SchemeType);
                            Accounts =
                                this.AccountArray.CurrentSchemeDefaultAccounts;
                            break;
                        case 'Saving':
                            console.log('SAVING======> ', scheme.SchemeType);
                            Accounts =
                                this.AccountArray.SavingSchemeDefaultAccounts;
                            break;
                        case 'DDS':
                            console.log('DDS======> ', scheme.SchemeType);
                            Accounts =
                                this.AccountArray.DDSSchemeDefaultAccounts;
                            break;
                        case 'Recurring':
                            console.log('RD======> ', scheme.SchemeType);
                            Accounts =
                                this.AccountArray.RDSchemeDefaultAccounts;
                            break;
                        case 'FD':
                            console.log('FD======> ', scheme.SchemeType);
                            Accounts =
                                this.AccountArray.FDSchemeDefaultAccounts;
                            break;
                        case 'MIS':
                            console.log('MIS======> ', scheme.SchemeType);
                            Accounts =
                                this.AccountArray.MISSchemeDefaultAccounts;
                            break;
                        default:
                            switch (scheme.SchemeType) {
                                case 'Loan':
                                    console.log(
                                        'Loan======> ',
                                        scheme.SchemeType,
                                    );
                                    Accounts =
                                        this.AccountArray
                                            .LoanSchemeDefaultAccount;
                                    break;
                                default:
                                    break;
                            }
                    }
                    console.log('typeof Accounts', typeof Accounts);
                    if (Array.isArray(Accounts)) {
                        // for (const defaultAccount of Accounts) {
                        for (const defaultAccount of Accounts) {
                            console.log(
                                'enter in account create==>',
                                defaultAccount['under_scheme'],
                            );
                            const accountScheme =
                                await this.schemeModel.findOne({
                                    where: {
                                        name: defaultAccount['under_scheme'],
                                    },
                                    transaction,
                                });
                            console.log('scheme_name==>', accountScheme.name);
                            const accountNumber =
                                previousData.modelInstance.Code +
                                SPACE +
                                defaultAccount['intermediate_text'] +
                                ' ' +
                                scheme.name;
                            const defaultSchemeAccount =
                                await this.accountModel.create(
                                    {
                                        AccountNumber: accountNumber,
                                        DefaultAC: 1,
                                        scheme_id: accountScheme.id,
                                        ModeOfOperation: 'Self',
                                        ActiveStatus: 1,
                                        member_id: defaultMember.id,
                                        // member_id: (await this.getDefaultMember(previousData.modelInstance)).id,
                                        branch_id:
                                            previousData.modelInstance.id,
                                        // staff_id: defaultStaff.id,
                                        staff_id: 1,
                                        Amount: 0,
                                        affectsBalanceSheet: 1,
                                        PAndLGroup:
                                            defaultAccount['PAndLGroup'],
                                        Group: defaultAccount['Group'],
                                        account_type: 'Default',
                                        repayment_mode: 'Cash',
                                        insurance_tenure: '1 Year',
                                        new_or_renew: 'New',
                                        dealer_id: 0,
                                        bike_surrendered: 0,
                                        is_given_for_legal_process: 0,
                                        is_in_legal: 0,
                                        agent_id: 0,
                                        collector_id: 0,
                                        team_id: 0,
                                        mo_id: 0,
                                        is_dirty: 0,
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
                                'account create==>',
                                defaultSchemeAccount.AccountNumber,
                            );
                            // console.log('exit in account create==>', defaultSchemeAccount);
                        }
                    } else if (typeof Accounts === 'object') {
                        for (const [key, value] of Object.entries(Accounts)) {
                            // Your logic for object iteration
                            console.log('KEyyyyyy   ==>', key);
                            console.log('valueeeeee ===> ', value);
                        }
                    } else {
                        console.error(
                            'Invalid type for Accounts:',
                            typeof Accounts,
                        );
                    }
                }
            }

            const otherBranches = await this.branchModel.findAll({
                where: {
                    id: { [Op.ne]: previousData.modelInstance.id },
                },
                transaction,
            });
            for (const otherBranch of otherBranches) {
                await this.createBranchAndDivisionAccount(
                    otherBranch,
                    previousData.modelInstance,
                    transaction,
                );
                await this.createBranchAndDivisionAccount(
                    previousData.modelInstance,
                    otherBranch,
                    transaction,
                );
                // console.log('otherBranch ==>', otherBranch);
                // console.log('currentBranch ==>', previousData.modelInstance);
            }

            const udrBranchClosing = await this.closingModel.findOne({
                where: { branch_id: 2 },
                transaction,
            });
            if (udrBranchClosing) {
                const closingNewBranchModel = await this.closingModel.findOne({
                    where: { branch_id: previousData.modelInstance.id },
                    transaction,
                });
                await this.closingModel.create(
                    {
                        branch_id: previousData.modelInstance.id,
                        daily: udrBranchClosing.weekly,
                        weekly: udrBranchClosing.weekly,
                        monthly: udrBranchClosing.monthly,
                        halfyearly: udrBranchClosing.halfyearly,
                        yearly: udrBranchClosing.yearly,
                    },
                    { transaction },
                );
                console.log('closing ==>', closingNewBranchModel);
            }
        } catch (error) {
            throw error;
        }
        return previousData;
    }
    async createBranchAndDivisionAccount(
        currentBranch: Branch,
        otherBranch: Branch,
        transaction: Transaction,
    ): Promise<void> {
        if (!(currentBranch instanceof Branch) || !currentBranch)
            throw new Error(
                'Argument currentBranch must be a loaded Branch Model',
            );
        if (!(otherBranch instanceof Branch) || !otherBranch)
            throw new Error(
                'Argument otherBranch must be a loaded Branch Model',
            );

        const scheme = await this.schemeModel.findOne({
            where: { name: BRANCH_AND_DIVISIONS },
        });
        // console.log('BRANCH_AND_DIVISIONS Scheme ==>', scheme.name);
        const accountNumber =
            otherBranch.Code +
            SPACE +
            BRANCH_AND_DIVISIONS +
            ' FOR ' +
            currentBranch.Code;
        // console.log('BRANCH_AND_DIVISIONS Account ==>', accountNumber);
        // console.log('this.getDefaultMember', await this.getDefaultMember(currentBranch, transaction));
        const branchAndDivision = await this.accountModel.create(
            {
                // member_id: 1,
                member_id: await this.getDefaultMember(
                    currentBranch,
                    transaction,
                ),
                scheme_id: scheme.id,
                branch_id: currentBranch.id,
                staff_id: 1,
                AccountNumber: accountNumber,
                DefaultAC: 1,
                ModeOfOperation: 'Self',
                ActiveStatus: 1,
                Amount: 0,
                affectsBalanceSheet: 1,
                PAndLGroup: 'Branch & Divisions',
                Group: 'Branch & Divisions',
                account_type: null,
                repayment_mode: 'Cash',
                insurance_tenure: '1 Year',
                new_or_renew: 'New',
                dealer_id: 0,
                bike_surrendered: 0,
                is_given_for_legal_process: 0,
                is_in_legal: 0,
                agent_id: 0,
                collector_id: 0,
                team_id: 0,
                mo_id: 0,
                is_dirty: 0,
                bank_account_limit: 0,
                scheme_name: scheme.name,
                scheme_type: scheme.SchemeType,
                scheme_sub_type: scheme.type,
                scheme_json: scheme.toJSON(),
            },
            {
                transaction,
            },
        );
        console.log(
            'BRANCH_AND_DIVISIONS Account Create==>',
            branchAndDivision.AccountNumber,
        );
    }
    async createDefaultStaff(
        branch: Branch,
        transaction: Transaction,
    ): Promise<Staff> {
        if (!this.branchModel) {
            throw new Error(
                'Branch must be loaded before creating default Staff',
            );
        }
        console.log('branhc', branch);
        const staff = await this.staffModel.create(
            {
                name: branch.name,
                username: branch.name,
                password: 'admin',
                AccessLevel: 80,
                branch_id: branch.id,
            },
            {
                transaction,
            },
        );
        console.log('createDefaultStaffffffffff=>', staff);
        return staff;
    }
    async createDefaultMember(
        branch: Branch,
        defaultStaff: Staff,
        transaction: Transaction,
    ): Promise<Member> {
        if (!this.branchModel) {
            throw new Error(
                'Branch must be loaded before creating default member',
            );
        }

        const member = await this.memberModel.create(
            {
                name: branch.Code + SPACE + 'Default',
                branch_id: branch.id,
                IsMinor: 0,
                bankbranch_a_id: 0,
                bankbranch_b_id: 0,
                bank_account_number_1: 1234,
                bank_account_number_2: 4567,
                member_type: 'General',
                staff_id: defaultStaff.id,
                FilledForm60: 1,
                parent_member_id: 0,
                username: 'abc',
                password: 'abc',
                AdharNumber: 123498034512,
                CurrentAddress_json: {},
            },
            {
                transaction,
            },
        );
        console.log('createDefaultMemberssssssss=>', member);
        return member;
    }
    async getDefaultMember(
        branch: Branch,
        transaction: Transaction,
    ): Promise<Member> {
        if (!(branch instanceof Branch))
            throw new Error(
                'Branch must be loaded before getting the default member',
            );

        const member = await this.memberModel.findOne({
            where: { name: branch.Code + SPACE + 'Default' },
            transaction,
        });
        // console.log('getDefaultMemberrrrrrr=> ', member);
        return member.id;
    }
}
