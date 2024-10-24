import {
    IsArray,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

class JointMemberDTO {
    id: number;
    name: string;
}

export class SavingAccountCreateDataDTO {
    @IsString()
    @IsNotEmpty()
    AccountNumber: string;

    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    @IsNumber()
    Amount: number;

    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    @IsNumber()
    @IsNotEmpty()
    member_id: number | null;

    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    @IsNumber()
    @IsNotEmpty()
    staff_id: number | null;

    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    @IsNumber()
    @IsNotEmpty()
    scheme_id: number | null;

    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    @IsNumber()
    @IsNotEmpty()
    branch_id?: number | null;

    @IsString()
    @IsNotEmpty()
    PAndLGroup: string | null;

    @IsString()
    @IsNotEmpty()
    Group: string | null;

    @IsString()
    @IsNotEmpty()
    Nominee: string | null;

    @IsString()
    @IsNotEmpty()
    RelationWithNominee: string | null;

    @IsString()
    MinorNomineeParentName: string | null;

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
    scheme_sub_type: string | null;

    @IsString()
    scheme_json: string | null;

    @IsArray()
    @IsOptional()
    @Transform(({ value }) => {
        if (value && typeof value === 'string') {
            return JSON.parse(value);
        }
        return value;
    })
    joint_members: JointMemberDTO[];

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    team_id?: number;
    @IsString()
    transaction_reference: string;
    @IsString()
    transaction_reference_type: 'cash' | 'online' | 'cheque' | 'transfer';

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    debit_account_id: number;
}
