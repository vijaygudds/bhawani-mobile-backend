import { IsOptional, IsString, ValidateNested } from 'class-validator';

export class TaxDTO {
    label: string;
    value: number;
}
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
    item_amount: number;
    tax: string;
    cgst: number;
    sgst: number;
    igst: number;
    tax_excluded: number;
    // @ValidateNested({ each: true })
    // tax: TaxDTO[];
}

export class PurchaseAccount {
    id: number;
    AccountNumber: string;
    scheme_name: string;
    scheme_type: string;
    scheme_sub_type: string | null;
    branch_id: number;
    account_type: string;
    // items: DefaultAccount;
    label: string;
    value: number;
}

export class DefaultSupplierAccountPurchaseTransactionDataDTO {
    // @IsNumber()
    tds_amount: number | null;

    // @IsNumber()
    // @IsNotEmpty()
    invoice_no: number | null;

    @IsString()
    @IsOptional()
    tds_for: string | null;
    @IsString()
    // @IsNotEmpty()
    narration: string | null;

    @ValidateNested({ each: true })
    purchase_from_account: PurchaseAccount;

    @ValidateNested({ each: true })
    items: ItemsDataDTO[];

    // @IsNumber()
    // @IsNotEmpty()
    // member_id: number | null;

    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
}
