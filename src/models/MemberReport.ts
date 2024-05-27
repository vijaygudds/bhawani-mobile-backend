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
import { Op, col, fn, literal } from 'sequelize';

@Scopes(() => ({
    multipleSM: {
        attributes: [
            'id',
            'name',
            'member_no',
            'FatherName',
            'CurrentAddress',
            [
                literal(
                    `(SELECT GROUP_CONCAT(AccountNumber SEPARATOR ', ') FROM accounts WHERE member_id = MemberReport.id and account_type='SM' AND ActiveStatus=1)`,
                ),
                'SMAccountNumbers',
            ],
        ],
        where: literal(
            `(SELECT COUNT(*) FROM accounts WHERE member_id = MemberReport.id and account_type='SM' AND ActiveStatus=1) > 1`,
        ),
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
