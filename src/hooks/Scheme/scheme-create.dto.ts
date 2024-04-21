import { IsNotEmpty, IsString } from 'class-validator';

export class SchemeDataDTO {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    type: string;

    // @IsNumber()
    // @IsNotEmpty()
    // member_id: number | null;

    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
}
