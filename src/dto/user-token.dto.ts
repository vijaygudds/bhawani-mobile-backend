import {
    IsNumber,
    IsString,
    IsNotEmpty,
    ValidateNested,
    IsObject,
    IsBoolean,
} from 'class-validator';
import { Type } from 'class-transformer';
import { MyDate } from '../helper/my-date';

class BranchDTO {
    @IsNumber()
    id: number;

    @IsNotEmpty()
    name: string;

    @IsString()
    address: string;

    // Code: 'UDR', id: 2, PerformClosings: true, SendSMS: true, published: true

    @IsString()
    Code: string;

    @IsBoolean()
    PerformClosings: boolean;

    @IsBoolean()
    SendSMS: boolean;

    @IsBoolean()
    published: boolean;
}

export class UserDTO {
    @IsNumber()
    id: number;

    @IsNotEmpty()
    username: string;

    @IsNumber()
    branch_id: number;

    @IsObject()
    @ValidateNested()
    @Type(() => BranchDTO)
    branch: BranchDTO;

    @IsObject()
    workingDate: MyDate;

    @IsString()
    AccessLevel: string;

    @IsString()
    name: string;

    @IsString()
    father_name: string;

    @IsString()
    mother_name: string;

    @IsBoolean()
    is_active: boolean;

    @IsString()
    pan_no: string;

    @IsString()
    mobile_no: string;

    @IsString()
    DOB: string;

    @IsString()
    created_at: string;
}
