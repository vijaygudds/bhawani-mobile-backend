import { Injectable } from '@nestjs/common';
import { BaseHook } from '../qnatk/src/hooks/base-hook';
import { Transaction } from 'sequelize';
import { Hook } from '../qnatk/src';

@Hook('REMOVE ME')
@Injectable()
export class TODO extends BaseHook {
    priority = 1;

    async execute(previousData: any, transaction: Transaction): Promise<any> {
        return previousData;
    }
}
