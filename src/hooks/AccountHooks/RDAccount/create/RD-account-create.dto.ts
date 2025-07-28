import {
    IsArray,
    IsBoolean,
    IsNotEmpty,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

class JointMemberDTO {
    id: number;
    name: string;
}

export class RDAccountCreateDataDTO {
    @IsString()
    @IsNotEmpty()
    AccountNumber: string;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    Amount: number;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    initial_opening_amount: number;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    member_id: number;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    debit_account_id: number;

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

    // @IsString()
    // scheme_json: string | null;
    @IsObject()
    @Transform(({ value }) => {
        if (value && typeof value === 'string') {
            return JSON.parse(value);
        }
        return value;
    })
    scheme_json: object | null;

    @IsArray()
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

    @IsBoolean()
    @IsOptional()
    @Type(() => Boolean)
    deactivatedSavingAccount?: boolean;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    agent_id?: number;

    @IsString()
    transaction_reference: string;
    @IsString()
    transaction_reference_type: 'cash' | 'online' | 'cheque' | 'transfer';
}
