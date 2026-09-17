import {
    IsNumber,
    IsOptional,
    IsString,
    ValidateNested,
    isString,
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

export interface CreditAccount {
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

export class AccountWithdrawlDataDTO {
    // @IsString()
    // @IsNotEmpty()
    AccountNumber: string;

    @IsNumber()
    @Type(() => Number)
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    Amount: number;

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
    @IsString()
    narration: string;

    @IsString()
    @IsOptional()
    transaction_reference: string;
    @IsString()
    @IsOptional()
    transaction_reference_type: 'cash' | 'online' | 'cheque' | 'transfer';
    transaction_id?: number;
    transaction_uuid?: string;
    deactivatedSavingAccount?: boolean;
    postInterest?: boolean;

    /* this value use only default account normal withdrawal only  */
    @IsNumber()
    @IsOptional()
    isDepositWithdrawal: number;

    @ValidateNested({ each: true })
    credit_account: CreditAccount;
}
