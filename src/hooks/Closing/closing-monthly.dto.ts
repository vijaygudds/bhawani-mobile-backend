import { IsNumber, IsString } from 'class-validator';

export class ClosingMonthlyDto {
    @IsNumber()
    branch_id: number;

    @IsString()
    closing_date: string;
}
