import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../auth/auth.guard';
import { BhawaniQnatkControllerService } from '../bhawani-qnatk-controller.service';

@Controller('closing')
@UseGuards(AuthGuard)
export class ClosingController {
    constructor(
        private qnatkControllerService: BhawaniQnatkControllerService,
    ) {}

    @Post(':branchId/:asOnDate')
    async closeBranch(
        @Param('branchId') branchId: number,
        @Param('asOnDate') asOnDate: string,
    ) {
        console.log('branchId', branchId);
        console.log('asOnDate', asOnDate);
    }
}
