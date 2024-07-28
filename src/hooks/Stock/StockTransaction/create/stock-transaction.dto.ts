import {
    IsNotEmpty,
    IsNumber,
    IsString,
    IsOptional,
    IsDate,
    Min,
    IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';

export enum TransactionType {
    OPENING = 1,
    PURCHASE = 2,
    PURCHASE_RETURN = 3,
    INTERNAL_MOVE = 4,
    BRANCH_TRANSFER = 5,
    ISSUE = 6,
    CONSUME = 7,
    SUBMIT = 8,
    USED_SUBMIT = 9,
    DEAD_SUBMIT = 10,
    SYSTEM_ADJUSTMENT = 11,
}

export class StockTransactionDTO {
    @IsNotEmpty()
    @IsString()
    narration: string;

    @IsNotEmpty()
    @IsEnum(TransactionType)
    transaction_template_type_id: TransactionType;

    @IsNotEmpty()
    @IsNumber()
    item_id: number;

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    qty: number;

    @IsNotEmpty()
    @IsNumber()
    @Min(0)
    rate: number;

    @IsNotEmpty()
    @Type(() => Date)
    @IsDate()
    created_at: Date;

    // Source-related fields
    @IsOptional()
    @IsNumber()
    from_branch_id?: number;

    @IsOptional()
    @IsNumber()
    from_container_id?: number;

    @IsOptional()
    @IsNumber()
    from_container_row_id?: number;

    @IsOptional()
    @IsNumber()
    from_staff_id?: number;

    @IsOptional()
    @IsNumber()
    from_agent_id?: number;

    @IsOptional()
    @IsNumber()
    from_dealer_id?: number;

    @IsOptional()
    @IsNumber()
    from_supplier_id?: number;

    // Destination-related fields
    @IsOptional()
    @IsNumber()
    to_branch_id?: number;

    @IsOptional()
    @IsNumber()
    to_container_id?: number;

    @IsOptional()
    @IsNumber()
    to_container_row_id?: number;

    @IsOptional()
    @IsNumber()
    to_staff_id?: number;

    @IsOptional()
    @IsNumber()
    to_agent_id?: number;

    @IsOptional()
    @IsNumber()
    to_dealer_id?: number;

    @IsOptional()
    @IsNumber()
    to_supplier_id?: number;
}
