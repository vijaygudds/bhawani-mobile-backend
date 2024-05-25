import { Column, Table, HasMany } from 'sequelize-typescript';
import { Member } from './Member';
import SMAccount from './Accounts/SM/SMAccount';
import SavingAccount from './Accounts/Saving/SavingAccount';
import LoanAccount from './Accounts/Loan/LoanAccount';

@Table /* ({
    tableName: 'member_reports',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
}) */
export class MemberReport extends Member {
    @HasMany(() => SMAccount, { foreignKey: 'member_id' })
    smAccounts: SMAccount[];

    @HasMany(() => SavingAccount, { foreignKey: 'member_id' })
    savingAccounts: SavingAccount[];

    @HasMany(() => LoanAccount, { foreignKey: 'member_id' })
    loanAccounts: LoanAccount[];
}
