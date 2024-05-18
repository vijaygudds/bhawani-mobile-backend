import { Injectable } from '@nestjs/common';
import { Sequelize } from 'sequelize-typescript';
import { QueryTypes } from 'sequelize';
import { UserDTO } from 'src/dto/user-token.dto';
import { ILACExecute } from 'src/qnatk/src';
import { BaseHook } from 'src/qnatk/src/hooks/base-hook';
import { InjectModel } from '@nestjs/sequelize';
import Account from 'src/models/Account';
import { Member } from 'src/models/Member';
import Staff from 'src/models/Staff';
import Premium from 'src/models/Premium';
import { Op } from 'sequelize';

@Injectable()
export class AccountForPrint extends BaseHook {
    constructor(@InjectModel(Account) private accountModel: typeof Account) {
        super();
    }
    async execute(previousData: ILACExecute<UserDTO>): Promise<any> {
        const AccountNumbers = (previousData.fetchOptions.where as any)
            .AccountNumbers;

        const accounts = await this.accountModel.findAll({
            attributes: [
                'id',
                'AccountNumber',
                'member_id',
                'agent_id',
                'Amount',
                'branch_id',
                'staff_id',
                'created_at',
            ],
            include: [
                {
                    model: Member,
                    as: 'member',
                    attributes: [
                        'id',
                        'name',
                        'FatherOrHusbandName',
                        'CurrentAddress',
                        'PermanentAddress',
                    ],
                    include: [
                        {
                            model: Account,
                            as: 'accounts',
                            attributes: ['id', 'AccountNumber'],
                            where: { account_type: 'SM', ActiveStatus: true },
                        },
                    ],
                },
                {
                    model: Staff,
                    as: 'staff',
                    attributes: ['id', 'name'],
                },
                {
                    model: Premium,
                    as: 'premiums',
                    attributes: ['id', 'Amount', 'account_id'],
                },
            ],
            where: {
                AccountNumber: { [Op.in]: AccountNumbers }, // Use the array of account numbers here
            },
        });

        const accountsJson = [];
        accounts.forEach((account) => {
            const accJson = account.toJSON();
            accJson.newValue = 1223;
            accountsJson.push(accJson);
        });

        return accountsJson;
    }
}
