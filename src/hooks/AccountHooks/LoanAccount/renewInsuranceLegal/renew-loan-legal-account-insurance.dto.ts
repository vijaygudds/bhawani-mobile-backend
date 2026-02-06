import { IsNumber, IsString, ValidateNested } from 'class-validator';

export interface Member {
    id: number;
    name: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    label: string;
    value: number;
}
export interface Guarantor {
    id: number;
    account_id: number;
    member_id: number;
    value: number;
    member: Member;
}
export interface LegalCase {
    id: number;
    account_id: number;
    case_on: string;
    value: number;
}
export interface MemberInsurance {
    id: number;
}

export interface renewAccounts {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    member_id: number;
    member: Member;
    label: string;
    value: number;
    memberInsurance: MemberInsurance;
    legalCase: LegalCase;
    guarantors: Guarantor;
}

export class NewOrRenewLoanLegalAccountDTO {
    // @IsString()
    // @IsNotEmpty()

    @IsNumber()
    insurance_duration: number;

    @IsString()
    narration: string;
    @IsString()
    insurance_date: string;

    @ValidateNested({ each: true })
    renewAccounts: renewAccounts[];
}
