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

export interface DebitCreditAccount {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    OpeningBalanceCr: string;
    OpeningBalanceDr: string;
    member: Member;
    label: string;
    value: number;
}

export class SharePurchaseDataDTO {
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
    @IsOptional()
    narration: string;
    // @IsString()
    // @IsOptional()
    // transaction_reference: string;
    // @IsString()
    // @IsOptional()
    // transaction_reference_type: string;
    @IsString()
    @IsOptional()
    transaction_reference: string;
    @IsString()
    @IsOptional()
    transaction_reference_type: 'cash' | 'online' | 'cheque' | 'transfer';

    @IsNumber()
    @Type(() => Number)
    shareCertificate: number;

    @ValidateNested({ each: true })
    debit_account: DebitCreditAccount;
    @ValidateNested({ each: true })
    deposit_in_account: DebitCreditAccount;

    @IsOptional()
    MarkDeactivated: boolean;
    @IsOptional()
    MarkDeactivatedLoanAccount: boolean;
    @IsOptional()
    isTransferable: boolean;

    @IsOptional()
    isBuyBack: boolean;
}
