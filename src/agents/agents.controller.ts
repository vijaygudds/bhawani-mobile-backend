import { Body, Controller, Post } from '@nestjs/common';
import { ValidationException } from '../qnatk/src/Exceptions/ValidationException';

@Controller('agents')
export class AgentsController {
    @Post('add')
    async addNew(@Body() body: any) {
        console.log(body);
        throw new ValidationException({
            member_id: ['The member_id field is required.'],
            agent_id: ['The agent_id field is required.'],
        });
    }
}
