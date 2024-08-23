import { Injectable } from '@nestjs/common';
import { AfterHookParamsWithFiles } from '../../../qnatk/src';
import { BeforeHookParams } from '../../../qnatk/src';
import { Transaction } from 'sequelize';
import { MemberService } from '../../../member/member.service';
import { BaseHook } from '../../../qnatk/src/hooks/base-hook';
import { Member } from '../../../models/Member';
import { UserDTO } from '../../../dto/user-token.dto';
import { BhawaniQnatkControllerService } from '../../../bhawani-qnatk-controller.service';
import { InjectModel } from '@nestjs/sequelize';
import Scheme from 'src/models/Scheme';

@Injectable()
export class MemberCreateGenerateMemberNumber extends BaseHook {
    priority = 1;

    constructor(
        private memberService: MemberService,
        private qnatkControllerService: BhawaniQnatkControllerService,
        @InjectModel(Scheme)
        private schemeModel: typeof Scheme,
    ) {
        super();
    }

    async execute(
        previousData: AfterHookParamsWithFiles<Member>,
        transaction: Transaction,
    ): Promise<BeforeHookParams<any>> {
        // const smAccountInfo: SMAccountDataDTO = {
        const smScheme = await this.schemeModel.findOne({
            where: {
                id: 6,
            },
            transaction,
        });
        // Convert the scheme object to a JSON string
        const smSchemeJsonString = JSON.stringify(smScheme);
        const smAccountInfo = {
            member_id: previousData.modelInstance.id,
            debit_account_id: previousData.data.debit_account_id,
            Amount: previousData.data.Amount,
            scheme_id: smScheme.id,
            // signature_file: previousData.files,
            branch_id: previousData.data.branch_id,
            Nominee: previousData.data.Nominee,
            RelationWithNominee: previousData.data.RelationWithNominee,
            NomineeAge: previousData.data.NomineeAge,
            MinorNomineeParentName: previousData.data.MinorNomineeParentName,
            MinorNomineeDOB: previousData.data.MinorNomineeDOB,
            staff_id: previousData.modelInstance.staff_id,
            // is_given_for_legal_process: 0,
            // is_in_legal: 0,
            // insurance_tenure: '1 Year',
            // bank_account_limit: 0,
            // PAndLGroup: 'Share Capital',
            // Group: 'Share Capital',
            // account_type: 'SM',
            // agent_id: null,
            // repayment_mode: 'Cash',
            // ModeOfOperation: 'Self',
            // affectsBalanceSheet: 1,
            // new_or_renew: 'New',
            AccountNumber: ' ',
            scheme_name: 'Share Capital',
            scheme_type: 'Default',
            scheme_sub_type: 'SM',
            scheme_json: smSchemeJsonString,
            PAndLGroup: 'Share Capital',
            Group: 'Share Capital',
            // scheme_type: 'Default',
            // scheme_name: 'Share Capital',
        };
        await this.qnatkControllerService.addNewWithFile<UserDTO>(
            'SMAccount',
            smAccountInfo,
            previousData.files,
            previousData.user,
            transaction,
        );

        return previousData;
    }
}
