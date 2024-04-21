import {
    IsNotEmpty,
    IsNumber,
    IsString,
    ValidateNested,
} from 'class-validator';

export interface DebitAccount {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    // member: Member;
    label: string;
    value: number;
}

export class MemorandumTransactionRowDataDTO {
    @IsNumber()
    @IsNotEmpty()
    account_id: number;

    @IsNumber()
    @IsNotEmpty()
    memorandum_transaction_id: number;

    @IsNumber()
    @IsNotEmpty()
    amount: number;

    @IsString()
    @IsNotEmpty()
    transaction_type: string;

    @IsString()
    narration: string;

    @ValidateNested({ each: true })
    debit_account: DebitAccount;

    // @IsString()
    // tax: string | null;

    // @IsNumber()
    // tax_amount: number | null;

    // @IsNumber()
    // tax_percentage: number | null;

    // @IsString()
    // tax_narration: string | null;

    // @IsNumber()
    // @IsNotEmpty()
    // amountCr: number;

    // @IsNumber()
    // @IsNotEmpty()
    // amountDr: number;

    // @IsNumber()
    // @IsNotEmpty()
    // tax_excluded_amount: number;

    // // @IsDate
    // created_at: Date;

    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
}
