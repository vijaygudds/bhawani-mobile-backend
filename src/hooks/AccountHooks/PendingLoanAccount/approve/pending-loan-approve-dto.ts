import { ActionDTO } from '../../../../qnatk/src';
import { PendingLoanAccountCreateDataDTO } from '../create/Pending-Loan-account-create.dto';
import { IsObject } from 'class-validator';
import { Type } from 'class-transformer';

export class PendingLoanApproveDTO {
    @IsObject()
    @Type(() => ActionDTO)
    action: ActionDTO;

    @IsObject()
    @Type(() => PendingLoanAccountCreateDataDTO)
    record: PendingLoanAccountCreateDataDTO;
}
