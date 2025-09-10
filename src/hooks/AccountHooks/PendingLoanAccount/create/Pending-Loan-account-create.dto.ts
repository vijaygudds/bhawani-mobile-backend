import {
    IsArray,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    ValidateIf,
    ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

class GuarantorDTO {
    @IsNumber()
    id: number;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    label: string;

    @IsString()
    @IsNotEmpty()
    FatherName: string;
}

export class ExtraInfoDTO {
    @IsArray()
    @IsOptional()
    joint_members: any[];

    // Define other properties of documents_feeded, etc.
    // ...

    @IsNumber()
    @Type(() => Number)
    loan_from_account: number;

    @IsNumber()
    @Type(() => Number)
    insurance_amount: number;

    @IsNumber()
    other_account_cr_amount: number;
    @IsString()
    @IsOptional()
    nach_bank: string;

    // @IsDate()
    @Type(() => Number)
    emi_start_date: number;

    @Type(() => Number)
    commission: number;

    @ValidateNested({ each: true })
    @Type(() => GuarantorDTO)
    @IsArray()
    guarantors: GuarantorDTO[];
}

export class PendingLoanAccountCreateDataDTO {
    @IsNumber()
    @IsOptional()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    id?: number;

    @IsString()
    @IsNotEmpty()
    AccountNumber: string;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    Amount: number;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    member_id: number;

    // @IsNumber()
    // @IsNotEmpty()
    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
    // debit_account_id: number;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    staff_id: number | null;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    scheme_id: number | null;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    branch_id?: number | null;

    @IsNumber()
    @IsOptional()
    @Transform(({ value }) => (value !== undefined ? Number(value) : undefined))
    @ValidateIf((o) => o.account_type === 'Loan Against Deposit')
    LoanAgainstAccount_id?: number | null;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    @IsOptional()
    agent_id?: number | null;

    @IsString()
    @IsNotEmpty()
    PAndLGroup: string | null;

    @IsString()
    @IsNotEmpty()
    Group: string | null;

    // @IsString()
    // @IsNotEmpty()
    // Nominee: string | null;

    // @IsString()
    // @IsNotEmpty()
    // RelationWithNominee: string | null;

    // @IsString()
    // MinorNomineeParentName: string | null;

    // @IsNumber()
    // @IsNotEmpty()
    // NomineeAge: number | null;

    @IsString()
    @IsNotEmpty()
    scheme_name: string | null;

    @IsString()
    @IsNotEmpty()
    scheme_type: string | null;

    @IsString()
    @IsNotEmpty()
    account_type: string | null;

    @IsString()
    @IsNotEmpty()
    scheme_sub_type: string | null;

    @IsObject()
    @Transform(({ value }) => {
        if (value && typeof value === 'string') {
            return JSON.parse(value);
        }
        return value;
    })
    scheme_json: object | null;

    @ValidateNested()
    @Type(() => ExtraInfoDTO)
    @Transform(({ value }) => {
        if (value && typeof value === 'string') {
            return JSON.parse(value);
        }
        return value;
    })
    extra_info: ExtraInfoDTO;

    transaction_id?: number;
    transaction_uuid?: string;
    // sig_image: string | null;
    // doc_image: string | null;
}
