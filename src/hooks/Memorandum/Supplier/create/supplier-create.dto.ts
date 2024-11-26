import { IsBoolean, IsNotEmpty, IsString } from 'class-validator';

export class SupplierDataDTO {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    // @IsNotEmpty()
    organization: string;

    @IsBoolean()
    createAccount: boolean;
    // @IsNumber()
    // @IsNotEmpty()
    // member_id: number | null;

    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
}
