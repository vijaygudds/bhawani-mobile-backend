import {
    Column,
    Table,
    HasMany,
    Sequelize,
    Scopes,
} from 'sequelize-typescript';
import { Member } from './Member';
import SMAccount from './Accounts/SM/SMAccount';
import SavingAccount from './Accounts/Saving/SavingAccount';
import LoanAccount from './Accounts/Loan/LoanAccount';
import { Op, col, fn } from 'sequelize';

@Scopes(() => ({
    multipleSM: {
        attributes: {
            include: [
                [col('MemberReport.id'), 'id'],
                [col('MemberReport.name'), 'name'],
                [col('MemberReport.member_no'), 'member_no'],
                [col('MemberReport.FatherName'), 'FatherName'],
                [col('MemberReport.CurrentAddress'), 'CurrentAddress'],
                [col('MemberReport.PermanentAddress'), 'PermanentAddress'],
                [col('MemberReport.PhoneNos'), 'PhoneNos'],
                [col('MemberReport.created_at'), 'created_at'],
                [col('MemberReport.is_active'), 'is_active'],
                [fn('COUNT', col('smAccounts.id')), 'activeSMAccountCount'],
            ],
        },
        include: [
            {
                model: SMAccount,
                as: 'smAccounts',
                attributes: ['smAccounts.id'],
                where: {
                    ActiveStatus: true,
                },
                required: false,
            },
        ],
        group: [
            'MemberReport.id',
            'MemberReport.name',
            'MemberReport.member_no',
            'MemberReport.FatherName',
            'MemberReport.CurrentAddress',
            'MemberReport.PermanentAddress',
            'MemberReport.PhoneNos',
            'MemberReport.created_at',
            'MemberReport.is_active',
        ],
        having: {
            activeSMAccountCount: {
                [Op.gt]: 1,
            },
        },
    },
}))
@Table
export class MemberReport extends Member {
    @HasMany(() => SMAccount, { foreignKey: 'member_id' })
    smAccounts: SMAccount[];

    @HasMany(() => SavingAccount, { foreignKey: 'member_id' })
    savingAccounts: SavingAccount[];

    @HasMany(() => LoanAccount, { foreignKey: 'member_id' })
    loanAccounts: LoanAccount[];
}
