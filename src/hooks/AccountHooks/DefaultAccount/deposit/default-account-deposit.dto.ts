import {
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

export interface DebitAccount {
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

export interface Staff {
    id: number;
    name: string;
    father_name: string;
    label: string;
    value: number;
}

export class DefaultAccountDepositDataDTO {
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
    @ValidateNested({ each: true })
    staff: Staff;

    @IsNumber()
    @Type(() => Number)
    gstEntry: number;
    @IsString()
    transaction_reference: string;
    @IsString()
    transaction_reference_type: 'cash' | 'online' | 'cheque' | 'transfer';
    @IsString()
    @IsOptional()
    receipt_date: string;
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
    debit_account: DebitAccount;

    transaction_id?: number;
    transaction_uuid?: string;

    @IsNumber()
    @IsOptional()
    TransferMode: number;
}
