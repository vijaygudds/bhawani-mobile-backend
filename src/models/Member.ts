import {
    BelongsTo,
    Column,
    ForeignKey,
    HasMany,
    Model,
    Table,
} from 'sequelize-typescript';
import Branch from './Branch';
import Account from './Account';
import { randomStringGenerator } from '@nestjs/common/utils/random-string-generator.util';
import Staff from './Staff';
import BankBranch from './BankBranch';
import { DataTypes } from 'sequelize';
import MemberDocuments from './MemberDocuments';
import ShareCertificate from './ShareCertificate';
import AccountDocuments from './AccountDocuments';

@Table({
    tableName: 'members',
    createdAt: 'created_at',
    updatedAt: 'updated_at',
})
export class Member extends Model {
    [x: string]: any;
    @Column
    title: string;

    @Column
    name: string;

    @Column
    member_no: number;

    @Column({
        defaultValue: randomStringGenerator(),
    })
    username: string;

    @Column
    MemberCode: string;

    @Column({
        defaultValue: randomStringGenerator(),
    })
    password: string;

    @Column
    DOB: Date;

    @Column
    PanNo: string;

    @Column
    AdharNumber: string;

    @Column
    PhoneNos: string;
    @Column
    email_ids: string;
    @Column
    PhoneNo1: string;
    @Column
    PhoneNo2: string;

    @Column({
        field: 'FatherName',
    })
    FatherOrHusbandName: string;

    @Column({
        field: 'RelationWithFatherField',
    })
    IsFatherOrHusband: string;

    @Column
    CurrentAddress: string;

    @Column
    Cast: string;

    @Column
    PermanentAddress: string;

    @Column
    colony: string;
    @Column
    village: string;
    @Column
    post: string;
    @Column
    landmark: string;

    @Column
    tehsil: string;

    @Column
    district: string;

    @Column
    city: string;

    @Column
    state: string;

    @Column
    pin_code: string;

    @Column
    Occupation: string;

    @Column
    Nominee: string;

    @Column
    RelationWithNominee: string;

    @Column
    NomineeAge: number;

    @Column
    Witness1Name: string;

    @Column
    Witness1FatherName: string;

    @Column
    Witness1Address: string;

    @Column
    Witness2Name: string;

    @Column
    Witness2FatherName: string;

    @Column
    Witness2Address: string;

    @Column
    IsMinor: boolean;

    @Column
    MinorDOB: Date;

    @Column
    ParentName: string;

    @Column
    ParentAddress: string;

    @Column
    RelationWithParent: string;

    @Column
    FilledForm60: boolean;

    @Column({
        defaultValue: true,
    })
    is_active: boolean;

    @Column({
        defaultValue: false,
    })
    is_agent: boolean;

    @Column({
        defaultValue: false,
    })
    is_defaulter: boolean;
    @Column
    defaulter_status: string;

    @Column
    doc_image_id: number;

    @ForeignKey(() => BankBranch)
    @Column
    bankbranch_a_id: number;

    @BelongsTo(() => BankBranch, 'bankbranch_a_id')
    bankbranch_a: BankBranch;

    @ForeignKey(() => BankBranch)
    @Column
    bankbranch_b_id: number;

    @BelongsTo(() => BankBranch, 'bankbranch_b_id')
    bankbranch_b: BankBranch;

    @Column
    bank_account_number_1: string;

    @Column
    bank_account_number_2: string;

    @Column({
        field: 'memebr_type',
    })
    member_type: string;

    @Column
    defaulter_on: Date;

    @Column
    gstin: string;
    @Column
    category: string;
    @Column
    purpose: string;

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

    @HasMany(() => Account, 'member_id')
    accounts: Account[];

    @HasMany(() => Account, {
        foreignKey: 'member_id',
        scope: {
            ActiveStatus: false,
        },
    })
    inActiveAccounts: Account[];

    @HasMany(() => ShareCertificate, 'current_member_id')
    shareCertificate: ShareCertificate[];

    @HasMany(() => AccountDocuments, 'member_id')
    memberDocuments: AccountDocuments[];

    @Column({
        type: DataTypes.JSON,
        get() {
            const rawValue = this.getDataValue('CurrentAddress_json');
            try {
                return typeof rawValue === 'string'
                    ? JSON.parse(rawValue)
                    : rawValue;
            } catch (error) {
                console.log('rawValue', rawValue);
                console.error(
                    'Error parsing JSON for CurrentAddress_json',
                    error,
                );
                return null; // or return rawValue if you prefer
            }
        },
        set(value: Record<string, unknown> | string) {
            // Setter: Automatically stringify the JSON object when assigned, if necessary
            this.setDataValue(
                'CurrentAddress_json',
                typeof value === 'string' ? value : JSON.stringify(value),
            );
        },
    })
    CurrentAddress_json: Record<string, unknown>;

    @Column
    photo_image: string;
    @Column
    doc_image: string;
    @Column
    MarkDeath: boolean;
    @Column
    Form60FillingDate: Date;
    // @Column
    // MarkDeathAppliedDate: Date;
}
