import { IsNotEmpty, IsString } from 'class-validator';

export class BranchDataDTO {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    Code: string;

    // @Transform(({ value }) =>
    //     value && !isNaN(Number(value)) ? Number(value) : value,
    // )
}
