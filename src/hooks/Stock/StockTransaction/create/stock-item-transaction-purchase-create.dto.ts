import { IsNumber, IsString, ValidateNested } from 'class-validator';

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
export class ItemsDataDTO {
    item: ItemDTO;
    qty: number;
    item_amount: number;
    tax: string;
}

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

export class StockPurchaseTransaction {
    @IsNumber()
    to_container_id: number | null;
    @IsNumber()
    to_container_row_id: number | null;
    @IsNumber()
    to_branch_id: number | null;
    @IsNumber()
    from_supplier_id: number | null;
    @IsNumber()
    transaction_template_type_id: number;
    // @IsNumber()
    // @IsNotEmpty()
    invoice_no: number | null;

    @IsString()
    // @IsNotEmpty()
    narration: string | null;

    // @ValidateNested({ each: true })
    // from_supplier: Supplier;

    @ValidateNested({ each: true })
    items: ItemsDataDTO[];

    // @IsNumber()
    // @IsNotEmpty()
    // member_id: number | null;

    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
}
