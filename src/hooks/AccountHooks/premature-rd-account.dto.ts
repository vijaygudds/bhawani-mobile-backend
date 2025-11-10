import {
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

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

export interface bonusAccount {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    member: Member;
    label: string;
    value: number;
}
export interface creditAccount {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    member: Member;
    label: string;
    value: number;
}
export interface chargesAccount {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    member: Member;
    label: string;
    value: number;
}

export class PreMatureAccountDataDTO {
    // @IsString()
    // @IsNotEmpty()
    AccountNumber: string;

    @IsNumber()
    @Type(() => Number)
    @IsOptional()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    maturity_amount: number;

    @IsNumber()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    credit_amount: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    charges_amount: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    bonus_amount: number;

    @IsString()
    narration: string;

    // ✅ Optional nullable nested objects
    @IsOptional()
    @IsObject()
    @ValidateNested()
    @Type(() => Object)
    charges_account?: chargesAccount | null;

    @IsOptional()
    @IsObject()
    @ValidateNested()
    @Type(() => Object)
    bonus_account?: bonusAccount | null;

    @ValidateNested({ each: true })
    credit_account: creditAccount;
}
