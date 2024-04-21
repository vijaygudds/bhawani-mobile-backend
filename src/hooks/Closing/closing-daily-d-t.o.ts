import { IsNumber, IsString } from 'class-validator';

export class ClosingDailyDTO {
    @IsNumber()
    id: number;

    @IsNumber()
    branch_id: number;

    @IsString()
    closing_date: string;
}
