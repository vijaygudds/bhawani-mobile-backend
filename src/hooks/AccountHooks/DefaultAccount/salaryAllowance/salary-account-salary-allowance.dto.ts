import {
    IsNumber,
    IsOptional,
    IsString,
    ValidateNested,
    isBoolean,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { IsDecimal } from 'sequelize-typescript';

// class debitAccountDTO {
//     @IsNumber()
//     @IsNotEmpty()
//     id: number;

//     @IsString()
//     @IsNotEmpty()
//     AccountNumber: string;

//     @IsString()
//     @IsNotEmpty()
//     label: string;

//     @IsNumber()
//     @IsNotEmpty()
//     branch_id: number;
// }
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

export interface securityAccount {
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
export interface tdsAccount {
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
export interface submittedAccount {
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

export class DefaultAccountSalaryAllowanceDataDTO {
    // @IsString()
    // @IsNotEmpty()
    AccountNumber: string;

    @IsNumber({ maxDecimalPlaces: 2 })
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    net_salary: number;

    @IsNumber({ maxDecimalPlaces: 2 })
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    submit_amount: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    tds: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    security_amount: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    pf: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    esi: number;

    @IsString()
    narration: string;
    @IsString()
    @IsOptional()
    tds_for: string;

    LockingStatus: boolean;

    @IsString()
    @IsOptional()
    lock_status_changed_reason: string;

    // @IsString()
    // transaction_type: string | null;
    // @IsNumber()
    // @IsNotEmpty()
    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
    // staff_id: number | null;

    // @IsNumber()
    // @IsNotEmpty()
    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
    // scheme_id: number | null;

    // @IsNumber()
    // @IsNotEmpty()
    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
    // branch_id?: number | null;

    @ValidateNested({ each: true })
    @IsOptional()
    submitted_account: submittedAccount;

    @ValidateNested({ each: true })
    @IsOptional()
    tds_account: tdsAccount;

    @ValidateNested({ each: true })
    @IsOptional()
    security_account: securityAccount;
}
