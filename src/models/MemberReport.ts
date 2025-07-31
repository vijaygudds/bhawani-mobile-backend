import { Table, HasMany, Scopes } from 'sequelize-typescript';
import { Member } from './Member';
import SMAccount from './Accounts/SM/SMAccount';
import SavingAccount from './Accounts/Saving/SavingAccount';
import LoanAccount from './Accounts/Loan/LoanAccount';
import { literal } from 'sequelize';
import AccountGuarantors from './AccountGuarantor';

@Scopes(() => ({
    multipleSM: {
        attributes: [
            'id',
            'name',
            'member_no',
            'FatherName',
            'CurrentAddress',
            [
                literal(`(
                    SELECT GROUP_CONCAT(AccountNumber SEPARATOR ', ') 
                    FROM accounts 
                    WHERE member_id = MemberReport.id 
                    AND account_type='SM' 
                    AND ActiveStatus=1
                )`),
                'SMAccountNumbers',
            ],
            [
                literal(`(
                    SELECT COUNT(*) 
                    FROM accounts 
                    WHERE member_id = MemberReport.id 
                    AND account_type='SM' 
                    AND ActiveStatus=1
                )`),
                'SMCounts',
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
    @HasMany(() => AccountGuarantors)
    guarantors: AccountGuarantors[];
}
