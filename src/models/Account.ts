import {
    BelongsTo,
    Column,
    CreatedAt,
    ForeignKey,
    HasMany,
    Model,
    Scopes,
    Table,
    Sequelize,
    AllowNull,
} from 'sequelize-typescript';
import { Member } from './Member';
import Branch from './Branch';
import Scheme from './Scheme';
import Staff from './Staff';
import { Dealer } from './Dealer';
import { DataTypes, literal, Op } from 'sequelize';
import Agent from './Agent';
import Premium from './Premium';
import { AccountTransactionRow } from './AccountTransactionRow';
import TeleCaller from './TeleCaller';
import Ro from './Ro';
import { MemberInsurance } from './MemberInsurance';
import NocLog from './NocLog';
import JointMember from './JointMember';
import AccountGuarantors from './AccountGuarantor';
import AccountDocuments from './AccountDocuments';
import { MemorandumTransactionRow } from './Memorandum/MemorandumTransactionRow';
import Supplier from './Memorandum/Supplier';
import { LegalAccountInfo } from './Legal/LegalAccountInfo';
import { LegalCase } from './Legal/LegalCase';

@Scopes(() => ({
    active: {
        where: {
            ActiveStatus: true,
        },
    },
    inactive: {
        where: {
            ActiveStatus: false,
        },
    },
    lock: {
        where: {
            LockingStatus: true,
        },
    },
    unlock: {
        where: {
            LockingStatus: false,
        },
    },
    matured: {
        where: {
            MaturedStatus: true,
        },
    },
    unmatured: {
        where: {
            MaturedStatus: false,
        },
    },
    bike_surrendered: {
        where: {
            bike_surrendered: true,
        },
    },
    bike_not_surrendered: {
        where: {
            bike_surrendered: false,
        },
    },
    is_in_legal: {
        where: {
            is_in_legal: true,
        },
    },
    is_not_in_legal: {
        where: {
            is_in_legal: false,
        },
    },
    is_given_for_legal_process: {
        where: {
            is_given_for_legal_process: true,
        },
    },
    is_not_given_for_legal_process: {
        where: {
            is_given_for_legal_process: false,
        },
    },
    balance: (amount: number, operator: string) => ({
        where: Sequelize.where(
            Sequelize.literal(
                `(OpeningBalanceCr + CurrentBalanceCr) - (OpeningBalanceDr + CurrentBalanceDr)`,
            ),
            operator,
            amount,
        ),
    }),
    balanceZero: {
        where: Sequelize.literal(
            `(OpeningBalanceCr + CurrentBalanceCr) - (OpeningBalanceDr + CurrentBalanceDr) = 0`,
        ),
    },
    balanceGreaterThanZero: {
        where: Sequelize.literal(
            `(OpeningBalanceCr + CurrentBalanceCr) - (OpeningBalanceDr + CurrentBalanceDr) > 0`,
        ),
    },
    balanceLessThanZero: {
        where: Sequelize.literal(
            `(OpeningBalanceCr + CurrentBalanceCr) - (OpeningBalanceDr + CurrentBalanceDr) < 0`,
        ),
    },
    balanceAsOnDate: (asOnDate: string) => ({
        attributes: {
            include: [
                [
                    literal(`(
                        SELECT SUM(tr.amountCr)
                        FROM transaction_row tr
                        INNER JOIN transactions t ON t.id = tr.transaction_id
                        WHERE tr.account_id = accounts.id AND t.created_at < '${asOnDate}'
                    )`),
                    'scr',
                ],
                [
                    literal(`(
                        SELECT SUM(tr.amountDr)
                        FROM transaction_row tr
                        INNER JOIN transactions t ON t.id = tr.transaction_id
                        WHERE tr.account_id = accounts.id AND t.created_at < '${asOnDate}'
                    )`),
                    'sdr',
                ],
                [
                    literal(`(
                        (SELECT COALESCE(SUM(tr.amountCr), 0)
                        FROM transaction_row tr
                        INNER JOIN transactions t ON t.id = tr.transaction_id
                        WHERE tr.account_id = accounts.id AND t.created_at < '${asOnDate}')
                        +
                        accounts.OpeningBalanceCr
                    )`),
                    'TotalCr',
                ],
                [
                    literal(`(
                        (SELECT COALESCE(SUM(tr.amountDr), 0)
                        FROM transaction_row tr
                        INNER JOIN transactions t ON t.id = tr.transaction_id
                        WHERE tr.account_id = accounts.id AND t.created_at < '${asOnDate}')
                        +
                        accounts.OpeningBalanceDr
                    )`),
                    'TotalDr',
                ],
            ],
        },
    }),
    excludeWithDocument9: {
        where: {
            id: {
                [Op.notIn]: literal(`(
                    SELECT accounts_id
                    FROM documents_submitted
                    WHERE documents_id = 9 AND (Description IS NOT NULL OR Description != '')
                    )`),
            },
        },
    },
}))
@Table({
    tableName: 'accounts',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export default class Account extends Model {
    @Column
    account_type: string;

    @Column
    ActiveStatus: boolean;

    @Column({
        type: DataTypes.STRING,
        allowNull: false,
    })
    AccountNumber: string;

    @Column
    DefaultAC: boolean;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('OpeningBalanceCr');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    OpeningBalanceCr: string;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('OpeningBalanceDr');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    OpeningBalanceDr: string;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('CurrentInterest');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    CurrentInterest: number;

    @Column
    LastCurrentInterestUpdatedAt: string;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('CurrentBalanceCr');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    CurrentBalanceCr: number;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('CurrentBalanceDr');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    CurrentBalanceDr: number;

    @Column
    PAndLGroup: string;
    @Column
    Group: string;
    @CreatedAt
    created_at: Date;
    @Column
    LockingStatus: boolean;
    @Column
    MaturedStatus: boolean;
    @Column
    ModeOfOperation: string;
    @Column
    bike_surrendered: boolean;

    @Column({
        allowNull: true,
    })
    bike_surrendered_on: Date;
    @Column
    bike_surrendered_by: boolean;
    @Column
    is_in_legal: boolean;
    @Column
    is_given_for_legal_process: boolean;
    @Column
    is_dirty: boolean;
    @Column
    is_bike_auctioned: boolean;
    @Column({
        allowNull: true,
    })
    bike_auctioned_on: Date;
    @Column
    is_final_recovery_notice_sent: boolean;
    @Column
    final_recovery_notice_sent_on: Date;
    @Column
    is_cheque_presented_in_bank: boolean;
    @Column({
        allowNull: true,
    })
    cheque_presented_in_bank_on: Date;
    @Column
    is_cheque_returned: boolean;
    @Column({
        allowNull: true,
    })
    cheque_returned_on: Date;
    @Column
    is_notice_sent_after_cheque_returned: boolean;
    @Column({
        allowNull: true,
    })
    notice_sent_after_cheque_returned_on: Date;
    @Column({
        allowNull: true,
    })
    is_legal_case_finalised: boolean;
    @Column({
        allowNull: true,
    })
    legal_case_finalised_on: Date;
    @Column
    is_bike_returned: boolean;
    @Column({
        allowNull: true,
    })
    bike_returned_on: Date;
    @Column
    bike_not_sold_reason: string;
    @Column
    legal_case_not_submitted_reason: string;
    @Column
    is_in_arbitration: boolean;
    @Column({
        allowNull: true,
    })
    arbitration_on: Date;
    @Column
    is_society_notice_sent: boolean;
    @Column({
        allowNull: true,
    })
    society_notice_sent_on: Date;
    @Column
    is_legal_notice_sent: boolean;
    @Column({
        allowNull: true,
    })
    legal_notice_sent_on: Date;
    @Column
    is_visit_done: boolean;
    @Column({
        allowNull: true,
    })
    visit_done_on: Date;
    @Column
    is_noc_handling_charge_received: boolean;
    @Column({
        allowNull: true,
    })
    noc_handling_charge_received_on: Date;
    @Column
    is_godowncharge_debited: boolean;
    @Column({
        allowNull: true,
    })
    godowncharge_debited_on: Date;
    @Column
    is_legal_notice_sent_for_bike_auction: boolean;
    @Column({
        allowNull: true,
    })
    legal_notice_sent_for_bike_auction_on: Date;
    @Column({
        allowNull: true,
    })
    legal_process_given_date: Date;
    @Column({
        allowNull: true,
    })
    legal_filing_date: string;
    @Column({
        allowNull: true,
    })
    LoanInsurranceDate: Date;

    @Column
    LoanInsurranceMonth: number;

    @Column
    LoanInsurranceYear: number;

    @Column
    insurance_tenure: string;

    @Column
    bank_account_limit: number;

    @Column
    affectsBalanceSheet: boolean;

    @ForeignKey(() => Scheme)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the scheme_id mandatory
    })
    scheme_id: number;

    @BelongsTo(() => Scheme, 'scheme_id')
    scheme: Scheme;

    @ForeignKey(() => Member)
    @Column({
        type: DataTypes.INTEGER,
        allowNull: false, // This makes the member_id mandatory
    })
    member_id: number;
    @BelongsTo(() => Member, 'member_id')
    member: Member;

    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
        defaultValue: false,
        // allowNull: false, // This makes the member_id mandatory
    })
    agent_id: number;

    @BelongsTo(() => Agent, 'agent_id')
    agent: Agent;

    @ForeignKey(() => Ro)
    @Column({
        type: DataTypes.INTEGER,
        defaultValue: false,
        // allowNull: false, // This makes the member_id mandatory
    })
    mo_id: number;

    @BelongsTo(() => Ro, 'mo_id')
    ro: Ro;

    @ForeignKey(() => Agent)
    @Column({
        type: DataTypes.INTEGER,
        defaultValue: false,
        // allowNull: false, // This makes the member_id mandatory
    })
    collector_id: number;

    @BelongsTo(() => Agent, 'collector_id')
    collector: Agent;

    @Column
    lock_status_changed_reason: string;
    @Column
    locking_type: string;
    @Column
    Nominee: string;

    @Column
    NomineeAge: number;

    @Column
    RelationWithNominee: string;
    @Column
    MinorNomineeDOB: string;
    @Column
    MinorNomineeParentName: string;

    @ForeignKey(() => Branch)
    @Column
    branch_id: number;

    @BelongsTo(() => Branch, 'branch_id')
    branch: Branch;

    @ForeignKey(() => Staff)
    @Column
    staff_id: number;

    @BelongsTo(() => Staff, 'staff_id')
    staff: Staff;
    @ForeignKey(() => Staff)
    @Column
    approved_by_id: number;

    @BelongsTo(() => Staff, 'approved_by_id')
    approvedBy: Staff;

    @ForeignKey(() => Dealer)
    @Column
    dealer_id: number;

    @BelongsTo(() => Dealer, 'dealer_id')
    dealer: Dealer;

    @Column
    scheme_name: string;

    @Column
    scheme_type: string;

    @Column
    scheme_sub_type: string;

    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('scheme_json');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error('Error parsing JSON for scheme_json', error);
                return null; // or return rawValue if you prefer
            }
        },
        set(value: Record<string, unknown> | string) {
            // Setter: Automatically stringify the JSON object when assigned, if necessary
            this.setDataValue(
                'scheme_json',
                typeof value === 'string' ? JSON.parse(value) : value,
            );
        },
    })
    scheme_json: Record<string, unknown>;

    @Column
    pan_no: string;

    @Column({
        type: DataTypes.DECIMAL(20, 3),
        get() {
            const value = this.getDataValue('Amount');
            return value !== null ? parseFloat(value) : 0;
        },
    })
    Amount: number;

    @Column
    new_or_renew: string;

    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('extra_info');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error('Error parsing JSON for extra_info', error);
                return null; // or return rawValue if you prefer
            }
        },
    })
    extra_info: Record<string, unknown>;
    @Column
    repayment_mode: string;

    @HasMany(() => Premium)
    premiums: Premium[];
    @HasMany(() => MemberInsurance)
    memberInsurance: MemberInsurance[];

    @Column
    team_id: number;

    @ForeignKey(() => Account)
    @Column
    intrest_to_account_id: number;

    @BelongsTo(() => Account, 'intrest_to_account_id')
    intrest_to_account: Account;

    @ForeignKey(() => Account)
    @Column
    MaturityToAccount_id: number;

    @BelongsTo(() => Account, 'MaturityToAccount_id')
    maturityToAccount: Account;

    @HasMany(() => Account)
    maturityFromAccounts: Account[];

    @HasMany(() => Account)
    intrest_from_accounts: Account[];

    @HasMany(() => AccountTransactionRow)
    accountTrRow: AccountTransactionRow[];

    @ForeignKey(() => Account)
    @Column
    LoanAgainstAccount_id: number;

    @BelongsTo(() => Account, 'LoanAgainstAccount_id')
    LoanAgainstAccount: Account;

    @ForeignKey(() => TeleCaller)
    @Column
    telecaller_id: number;

    @BelongsTo(() => TeleCaller, 'telecaller_id')
    teleCaller: TeleCaller;

    // @HasMany(() => Account)
    // intrest_from_accounts: Account[];

    @Column
    related_type: string;
    @Column
    related_type_id: number;
    @BelongsTo(() => Supplier, 'related_type_id')
    relatedType: Supplier;

    @Column
    maturity_date: Date;
    @Column
    inactive_date: Date;

    @Column
    sig_image: string;

    @Column
    doc_image: string;
    @Column
    bank_ifsc: string;

    @Column
    shareCertificateNo: number;

    @HasMany(() => NocLog)
    noc_logs: NocLog[];
    @HasMany(() => AccountGuarantors)
    guarantors: AccountGuarantors[];
    @HasMany(() => AccountDocuments)
    submittedDoc: AccountDocuments[];
    @HasMany(() => MemorandumTransactionRow)
    memorandumRows: MemorandumTransactionRow[];
    @HasMany(() => LegalAccountInfo)
    LegalAccountInfo: LegalAccountInfo[];
    @HasMany(() => LegalCase)
    legalCase: LegalCase[];
}
