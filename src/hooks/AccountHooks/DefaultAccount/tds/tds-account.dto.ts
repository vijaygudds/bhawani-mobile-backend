import {
    IsBoolean,
    IsNumber,
    IsObject,
    IsOptional,
    IsString,
    ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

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
    PanNo: string;
    label: string;
    value: number;
}

export interface creditAccountDTO {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    pan_no: string;
    member: Member;
    label: string;
    value: number;
}
export interface tdsAccountDTO {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    pan_no: string;
    member: Member;
    label: string;
    value: number;
}
export interface debitAccountDTO {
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

export class TaxDTO {
    label: string;
    value: number;
}

export class DefaultAccountTDSDataDTO {
    // @IsString()
    // @IsNotEmpty()
    AccountNumber: string;

    @IsNumber()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    Amount: number;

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
    tds: number;

    @IsString()
    narration: string;
    @IsString()
    pan_no: string;
    @IsString()
    @IsOptional()
    tds_for: string;
    // @IsString()
    // tax: string;
    @IsOptional()
    tax: TaxDTO[];

    @IsOptional()
    invoice_no: number | null;

    @IsNumber()
    @IsOptional()
    gst_amount: number;
    @IsBoolean()
    is_gstInvoice: boolean;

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
    debit_account: debitAccountDTO;

    @ValidateNested({ each: true })
    credit_account: creditAccountDTO;

    @ValidateNested({ each: true })
    @IsOptional()
    tds_account: tdsAccountDTO;

    transaction_id?: number;
    transaction_uuid?: string;
}
