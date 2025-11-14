import { Injectable } from '@nestjs/common';
import { Transaction } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ILACExecute } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import Staff from 'src/models/Staff';
import { Op } from 'sequelize';
import { AccountService } from 'src/account/account.service';
import Branch from 'src/models/Branch';
import JointMember from 'src/models/JointMember';
import Employee from 'src/models/Employee';

@Injectable()
export class EmployeeDetailsReportList extends BaseHook {
    constructor(
        @InjectModel(Employee) private employeeModel: typeof Employee,
        private accountService: AccountService,
    ) {
        super();
    }
    async execute(
        previousData: ILACExecute<UserDTO>,
        transaction: Transaction,
    ): Promise<any> {
        console.log('member list ', previousData.fetchOptions['id']);
        const emp = await this.employeeModel.findOne({
            include: ['branch', 'leaveRequest', 'leaveEntry', 'leaveBalance'],
            where: {
                id: previousData.fetchOptions['id'],
            },
        });

        // const lastTransaction = await this.accountTransactionRow.findOne({
        //     where: {
        //         account_id: account.id,
        //     },
        //     order: [['created_at', 'DESC']],
        //     limit: 1,
        // });
        console.log('Employee Model', emp);
        return {
            employee: emp.toJSON(),
            // lastTransaction: lastTransaction ? lastTransaction.toJSON() : {},
        };

        // return accJson;
    }
}
