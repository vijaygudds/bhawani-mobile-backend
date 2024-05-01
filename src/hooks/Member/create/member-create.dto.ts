import {
    IsNumber,
    IsString,
    IsBoolean,
    IsDate,
    IsOptional,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMemberDTO {
    @IsNumber()
    @Type(() => Number)
    branch_id: number;
    @IsNumber()
    @Type(() => Number)
    debit_account_id: number;

    @IsNumber()
    @Type(() => Number)
    staff_id: number;

    @IsString()
    state: string;

    @IsOptional()
    @Type(() => String)
    account_id: string | null;

    @IsString()
    title: string;

    @IsString()
    name: string;

    @IsString()
    FatherOrHusbandName: string;

    @IsString()
    PanNo: string;

    @IsString()
    AdharNumber: string;

    @IsString()
    CurrentAddress: string;

    @IsString()
    PermanentAddress: string;

    @IsString()
    tehsil: string;

    @IsString()
    district: string;

    @IsString()
    city: string;

    @IsString()
    landmark: string;

    @IsString()
    pin_code: string;

    @IsString()
    Cast: string;

    @IsString()
    Occupation: string;

    @IsDate()
    @Type(() => Date)
    DOB: Date;

    @IsString()
    PhoneNos: string;

    @IsString()
    Witness1Name: string;

    @IsString()
    Witness1FatherName: string;

    @IsString()
    Witness1Address: string;

    @IsString()
    Witness2Name: string;

    @IsString()
    Witness2FatherName: string;

    @IsString()
    Witness2Address: string;

    @IsOptional()
    @IsBoolean()
    @Type(() => Boolean)
    FillForm60: boolean;

    @IsBoolean()
    @Type(() => Boolean)
    IsMinor: boolean;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    bankbranch_a_id: number;

    @IsNumber()
    @IsOptional()
    @Type(() => Number)
    bankbranch_b_id: number;

    @IsString()
    @IsOptional()
    bank_account_number_1: string;

    @IsString()
    bank_account_number_2: string;

    @IsString()
    @IsOptional()
    member_type: string;

    @IsNumber()
    @Type(() => Number)
    member_no: number;
}
