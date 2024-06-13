import { IsNotEmpty, IsNumber, IsOptional, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export class AccountDocumentsDataDTO {
    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    id: number;
    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    id_value: number;

    @IsString()
    @IsNotEmpty()
    id_field: string;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    documents_id: number | null;

    @IsString()
    @IsNotEmpty()
    document_name: string;

    @IsString()
    Description: string;
    @IsNumber()
    @IsOptional()
    accounts_id: number;
    @IsNumber()
    @IsOptional()
    agent_id: number;
    @IsNumber()
    @IsOptional()
    member_id: number;
    @IsNumber()
    @IsOptional()
    dealer_id: number;
    @IsNumber()
    @IsOptional()
    agentguarantor_id: number;

    @IsString()
    @IsNotEmpty()
    doc_image: string;
}
