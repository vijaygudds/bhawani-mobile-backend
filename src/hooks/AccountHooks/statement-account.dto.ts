import { IsNumber } from 'class-validator';
import { Transform } from 'class-transformer';

class JointMemberDTO {
    id: number;
    name: string;
}

export class AccountStatementDataDTO {
    // @IsString()
    // @IsNotEmpty()
    // AccountNumber: string;

    @IsNumber()
    @Transform(({ value }) =>
        value && !isNaN(Number(value)) ? Number(value) : value,
    )
    account_id: number;

    from_date: Date;
    to_date: Date;
}
