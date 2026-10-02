import {
    IsBoolean,
    isNumber,
    IsNumber,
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
    label: string;
    value: number;
}
export interface Scheme {
    id: number;
    name: string;
    SchemeType: string;
    balance_sheet_id: string | null;
    MinLimit: number;
    MaxLimit: number;
    Interest: string;
    type: string;
    InterestMode: string;
    ActiveStatus: boolean;
    label: string;
    value: number;
}

export class DebitAccount {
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
    scheme_json: Scheme;
}

export class PenaltyAllocationDTO {
    @IsString()
    memorandum_type: string;

    @IsNumber()
    amount: number;
}

export class AccountDepositDataDTO {
    // @IsString()
    // @IsNotEmpty()
    AccountNumber: string;

    @IsNumber()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    Amount: number;

    @IsString()
    narration: string;
    @IsString()
    @IsOptional()
    transaction_type: string;
    @IsString()
    @IsOptional()
    memorandum_type: string;
    @IsNumber()
    @IsOptional()
    id: number;

    @IsNumber()
    @IsOptional()
    gstEntry: number;

    @IsNumber()
    @IsOptional()
    memoPenalty: number;
    defaultValue: 0;

    @IsNumber()
    @IsOptional()
    TransferMode: number;

    @IsNumber()
    @IsOptional()
    penalty: number;
    @IsNumber()
    @IsOptional()
    memorandumPenalty: number;
    @IsString()
    @IsOptional()
    receipt_date: string;

    @IsString()
    transaction_reference: string;
    @IsString()
    transaction_reference_type: 'cash' | 'online' | 'cheque' | 'transfer';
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

    @ValidateNested()
    @Type(() => DebitAccount)
    debit_account: DebitAccount;

    transaction_id?: number;
    transaction_uuid?: string;

    @IsBoolean()
    @IsOptional()
    deactivatedSavingAccount: boolean;

    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => PenaltyAllocationDTO)
    penaltyAllocations?: PenaltyAllocationDTO[];
}
