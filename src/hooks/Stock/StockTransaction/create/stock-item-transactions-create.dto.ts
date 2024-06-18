import {
    IsNumber,
    IsOptional,
    IsString,
    ValidateNested,
} from 'class-validator';

// export class ItemDTO {
//     id: number;
//     AccountNumber: string;
//     scheme_name: string;
//     scheme_type: string;
//     scheme_sub_type: string | null;
//     branch_id: number;
//     account_type: string;
//     label: string;
//     value: number;
// }
// export class ItemsDataDTO {
//     item: ItemDTO;
//     qty: number;
//     item_amount: number;
//     tax: string;
// }

export class Supplier {
    id: number;
    name: string;
    phone_nos: string;
    email_ids: string;
    address: string | null;
    pan_no: number;
    gstin: string;
    organization: string;
    // items: DefaultAccount;
    label: string;
    value: number;
}

export class StockTransactionCreateDTO {
    @IsNumber()
    @IsOptional()
    container_id: number | null;
    @IsNumber()
    @IsOptional()
    container_row_id: number | null;
    @IsNumber()
    @IsOptional()
    branch_id: number | null;
    @IsNumber()
    @IsOptional()
    item_id: number;
    // @IsNumber()
    // supplier_id: number;
    @IsNumber()
    @IsOptional()
    staff_id: number | null;
    @IsNumber()
    @IsOptional()
    dealer_id: number | null;
    @IsNumber()
    @IsOptional()
    agent_id: number | null;
    @IsNumber()
    transaction_template_type_id: number;
    @IsNumber()
    qty: number;
    // @IsNumber()
    // @IsNotEmpty()

    @IsString()
    narration: string | null;
}
