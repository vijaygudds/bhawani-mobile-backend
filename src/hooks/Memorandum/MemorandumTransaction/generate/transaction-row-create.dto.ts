import {
    IsBoolean,
    IsNotEmpty,
    IsNumber,
    IsString,
    ValidateNested,
} from 'class-validator';

export class ItemDTO {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    label: string;
    value: number;
}
export class memorandumTypes {
    label: string;
    value: string;
}
export class ItemsDataDTO {
    item: ItemDTO;
    // @ValidateNested({ each: true })
    // tax: TaxDTO[];
}
// export interface DebitAccount {
//     id: number;
//     AccountNumber: string;
//     scheme_name: string;
//     scheme_type: string;
//     scheme_sub_type: string | null;
//     branch_id: number;
//     account_type: string;
//     // member: Member;
//     label: string;
//     value: number;
// }

export class MemorandumTransactionRowDataDTO {
    @IsNumber()
    @IsNotEmpty()
    amount: number;

    @IsString()
    @IsNotEmpty()
    transaction_type: string;

    @IsString()
    @IsNotEmpty()
    memorandum_type: string;

    @IsString()
    narration: string;

    @IsBoolean()
    memoPenalty: boolean;
    defaultValue: 0;

    memorandumTypes: memorandumTypes[];
    @ValidateNested({ each: true })
    items: ItemsDataDTO[];
}
