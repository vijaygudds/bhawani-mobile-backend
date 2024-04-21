import {
    IsArray,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
class GuarantorDTO {
    id: number;
    name: string;
}
export class AgentCreateDataDTO {
    @IsString()
    @IsOptional()
    AccountNumber: string;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    account_id: number;

    @IsNumber()
    @Type(() => Number)
    code_no: number;

    @IsNumber()
    @IsOptional()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    sponsor_id: number | null;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    member_id: number;

    @IsNumber()
    @IsNotEmpty()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    cadre_id: number | null;

    @IsArray()
    @Transform(({ value }) => {
        if (value && typeof value === 'string') {
            return JSON.parse(value);
        }
        return value;
    })
    guarantors: GuarantorDTO[];
}
