import { IsString, ValidateNested } from 'class-validator';

export class BankODAccountLimitUpdate {
    // @IsNumber()
    new_od_limit: number;
}
