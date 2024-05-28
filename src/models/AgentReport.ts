import { Table, Scopes } from 'sequelize-typescript';
import { Member } from './Member';
import { literal } from 'sequelize';

@Scopes(() => ({
    selfCRPB: {
        attributes: [
            'id',
            'member_id',
            'AccountNumber',
            'account_id',
            'cadre_id',
            'current_individual_crpb',
            'CumulativeBusinessCreditPoints',
            'sponsor_id',
            'ActiveStatus',
            'added_by',
            'code_no',
            'created_at',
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
export class AgentReport extends Member {}
