import {
    IsInt,
    IsString,
    IsDate,
    IsEnum,
    ValidateNested,
    IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';

// Enum for 'closing' field
enum ClosingType {
    MANUAL = 'MANUAL',
    AUTO = 'AUTO',
    OFF = 'OFF',
}

class BranchDto {
    @IsInt()
    id: number;

    @IsString()
    name: string;
}

export class BranchClosingDTO {
    @IsInt()
    id: number;

    @IsDate()
    @Type(() => Date)
    daily: Date;

    @IsDate()
    @Type(() => Date)
    monthly: Date;

    @IsDate()
    @Type(() => Date)
    halfyearly: Date;

    @IsBoolean()
    @Type(() => Boolean)
    dry_run: boolean;

    @IsDate()
    @Type(() => Date)
    yearly: Date;

    @IsEnum(ClosingType)
    closing: ClosingType;

    @ValidateNested()
    @Type(() => BranchDto)
    branch: BranchDto;
}
