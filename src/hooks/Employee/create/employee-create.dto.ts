import { IsNotEmpty, IsNumber, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class EmployeeDataDTO {
    @IsString()
    title: string;
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    branch_id: number | null;

    @IsString()
    @IsNotEmpty()
    father_name: string;

    @IsString()
    @IsNotEmpty()
    mother_name: string;

    @IsString()
    @IsNotEmpty()
    employee_image_photo: string | null;

    @IsString()
    @IsNotEmpty()
    employee_image_signature: string | null;
}
