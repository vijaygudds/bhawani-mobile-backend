import { IsNumber, IsString } from 'class-validator';

export class ClosingYearlyDto {
    @IsNumber()
    branch_id: number;

    @IsString()
    closing_date: string;
}
