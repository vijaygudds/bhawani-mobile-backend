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
    debit_amount: number | 0;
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
    credit_amount: number | 0;
}
export interface ItemsOfAccounts {
    debitAccount: DebitAccount;
    creditAccount: CreditAccount;
}

export class OtherAmountReceivedAccountTransactionDataDTO {
    // @IsString()
    // @IsNotEmpty()
    AccountNumber: string;

    // @IsNumber()
    // // @Type(() => Number)
    // // @Transform(({ value }) =>
    // //     value && !isNaN(Number(value)) ? Number(value) : value,
    // // )
    // debit_amount: number;
    // @IsNumber()
    // // @Type(() => Number)
    // // @Transform(({ value }) =>
    // //     value && !isNaN(Number(value)) ? Number(value) : value,
    // // )
    // credit_amount: number;

    @IsString()
    narration: string;
    // @IsNumber()
    // transaction_type_id: number;

    // @IsString()
    // transaction_reference: string;
    // @IsString()
    // transaction_reference_type: 'cash' | 'online' | 'cheque','transfer';

    // @ValidateNested({ each: true })
    // debit_account: DebitAccount;
    // @ValidateNested({ each: true })
    // credit_account: CreditAccount;

    transaction_id?: number;
    transaction_uuid?: string;

    items: ItemsOfAccounts[];
    allDebitAccounts: any[];
    allCreditAccounts: any[];
}
