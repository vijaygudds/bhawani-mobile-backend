import { IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class PolicyDataDTO {
    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    id_value: number;

    @IsString()
    @IsNotEmpty()
    id_field: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    policy_type: string;

    @IsString()
    @IsNotEmpty()
    file: string;
}
