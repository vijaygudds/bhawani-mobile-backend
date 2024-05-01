import {
    IsBoolean,
    IsNotEmpty,
    IsNumber,
    IsString,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { DebitOrCreditInfo } from '../../../transaction/transaction-context';

export class DebitCreditWithTransactionDto {
    @ValidateNested()
    @Type(() => DebitOrCreditInfo)
    account: DebitOrCreditInfo;

    @IsNumber()
    @IsNotEmpty()
    transactionId: number;

    @IsBoolean()
    onlyTransaction: boolean = false;

    @IsNumber()
    @IsNotEmpty()
    transactionTypeId: number;

    @IsNumber()
    @IsNotEmpty()
    staff_id: number;

    @IsNumber()
    @IsNotEmpty()
    branch_id: number;

    @IsNumber()
    reference_id: number;

    @IsNumber()
    voucher_no: number;

    @IsString()
    narration: string;

    @IsString()
    transactionDate: string;

    @IsString()
    transaction_reference_type: string;

    @IsString()
    transaction_reference: string;

    @IsString()
    uuid: string;
}
